import { Injectable, NotFoundException } from '@nestjs/common'
import {
  assignTeamsToGroups,
  computeTournamentStandings,
  generateRoundRobinSchedule,
  selectAdvancingTeams,
} from '@repo/bowling-engine'
import { AwardType, TournamentFormat, TournamentStatus } from '@repo/shared-types'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class TournamentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listTournaments() {
    const tournaments = await this.prisma.tournament.findMany({
      include: {
        alley: { select: { id: true, name: true, city: true } },
        assignedScorekeeper: { select: { id: true, fullName: true } },
        teams: { include: { roundScores: true } },
        roundScores: true,
        matches: { include: { participants: true } },
      },
      orderBy: { title: 'asc' },
    })

    return tournaments.map((t) => this.serializeTournament(t))
  }

  async getTournamentById(id: string) {
    const t = await this.prisma.tournament.findUnique({
      where: { id },
      include: {
        alley: { select: { id: true, name: true, city: true } },
        assignedScorekeeper: { select: { id: true, fullName: true } },
        teams: { include: { roundScores: true } },
        roundScores: true,
        matches: { include: { participants: true } },
      },
    })
    if (!t) throw new NotFoundException('Tournament not found.')
    return this.serializeTournament(t)
  }

  async createTournament(
    organizerId: string,
    input: {
      title: string
      alleyId: string
      assignedScorekeeperId?: string | null
      format: string
      isCumulativeScoring: boolean
      teams: { teamName: string; squadId?: string | null; groupName?: string | null }[]
    },
  ) {
    const created = await this.prisma.tournament.create({
      data: {
        title: input.title,
        alleyId: input.alleyId,
        organizerId,
        assignedScorekeeperId: input.assignedScorekeeperId ?? null,
        format: input.format,
        isCumulativeScoring: input.isCumulativeScoring,
        currentRound: 1,
        status: TournamentStatus.LIVE,
      },
    })

    const teamData = input.teams.map((team, index) => ({
      tournamentId: created.id,
      squadId: team.squadId ?? null,
      teamName: team.teamName,
      groupName:
        input.format === TournamentFormat.GROUP_STAGE
          ? team.groupName || `Group ${String.fromCharCode(65 + (index % 2))}`
          : null,
    }))

    await this.prisma.tournamentTeam.createMany({ data: teamData })

    const teams = await this.prisma.tournamentTeam.findMany({
      where: { tournamentId: created.id },
    })

    if (input.format === TournamentFormat.GROUP_STAGE) {
      const assignments = assignTeamsToGroups(
        teams.map((t) => t.id),
        2,
      )
      for (const a of assignments) {
        const supplied = input.teams.find((x) => x.groupName && teams.find((t) => t.id === a.teamId)?.teamName === x.teamName)
        if (!supplied) {
          await this.prisma.tournamentTeam.update({
            where: { id: a.teamId },
            data: { groupName: a.groupName },
          })
        }
      }
    }

    return this.getTournamentById(created.id)
  }

  async recordRoundScore(
    tournamentId: string,
    input: { tournamentTeamId: string; roundNumber: number; roundScore: number },
  ) {
    const existing = await this.prisma.tournamentRoundScore.findUnique({
      where: {
        tournamentTeamId_roundNumber: {
          tournamentTeamId: input.tournamentTeamId,
          roundNumber: input.roundNumber,
        },
      },
    })

    if (existing) {
      await this.prisma.tournamentRoundScore.update({
        where: { id: existing.id },
        data: { roundScore: input.roundScore },
      })
    } else {
      await this.prisma.tournamentRoundScore.create({
        data: {
          tournamentId,
          tournamentTeamId: input.tournamentTeamId,
          roundNumber: input.roundNumber,
          roundScore: input.roundScore,
          penaltyOrBonusPoints: 0,
        },
      })
    }

    await this.recomputeTeamTotals(tournamentId)
    return this.getTournamentById(tournamentId)
  }

  async adjustPoints(
    tournamentId: string,
    input: {
      tournamentTeamId: string
      roundNumber: number
      penaltyOrBonusPoints: number
      adjustmentReason: string
    },
  ) {
    const existing = await this.prisma.tournamentRoundScore.findUnique({
      where: {
        tournamentTeamId_roundNumber: {
          tournamentTeamId: input.tournamentTeamId,
          roundNumber: input.roundNumber,
        },
      },
    })

    if (existing) {
      await this.prisma.tournamentRoundScore.update({
        where: { id: existing.id },
        data: {
          penaltyOrBonusPoints: input.penaltyOrBonusPoints,
          adjustmentReason: input.adjustmentReason,
        },
      })
    } else {
      await this.prisma.tournamentRoundScore.create({
        data: {
          tournamentId,
          tournamentTeamId: input.tournamentTeamId,
          roundNumber: input.roundNumber,
          roundScore: 0,
          penaltyOrBonusPoints: input.penaltyOrBonusPoints,
          adjustmentReason: input.adjustmentReason,
        },
      })
    }

    await this.recomputeTeamTotals(tournamentId)
    return this.getTournamentById(tournamentId)
  }

  async convertToRoundRobin(tournamentId: string, atRound?: number) {
    const tournament = await this.prisma.tournament.findUnique({ where: { id: tournamentId } })
    if (!tournament) throw new NotFoundException('Tournament not found.')

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        format: TournamentFormat.ROUND_ROBIN,
        convertedToRrAtRound: atRound ?? tournament.currentRound,
      },
    })

    return this.getTournamentById(tournamentId)
  }

  async toggleScoringMode(tournamentId: string, isCumulativeScoring: boolean) {
    const tournament = await this.prisma.tournament.findUnique({ where: { id: tournamentId } })
    if (!tournament) throw new NotFoundException('Tournament not found.')

    await this.prisma.tournament.update({
      where: { id: tournamentId },
      data: { isCumulativeScoring },
    })

    return this.getTournamentById(tournamentId)
  }

  async advanceRound(tournamentId: string, input: { advanceTopN?: number; markAsFinal: boolean }) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { teams: { include: { squad: { include: { members: true } } } } },
    })
    if (!tournament) throw new NotFoundException('Tournament not found.')

    if (input.advanceTopN && input.advanceTopN < tournament.teams.length) {
      const activeTeams = tournament.teams.filter((t) => !t.isEliminated)
      const selection = selectAdvancingTeams(activeTeams, input.advanceTopN)
      if (selection.eliminatedIds.length > 0) {
        await this.prisma.tournamentTeam.updateMany({
          where: { id: { in: selection.eliminatedIds } },
          data: { isEliminated: true },
        })
      }
    }

    if (input.markAsFinal) {
      await this.prisma.tournament.update({
        where: { id: tournamentId },
        data: { status: TournamentStatus.COMPLETED },
      })

      const topTeam = [...tournament.teams]
        .filter((t) => !t.isEliminated)
        .sort((a, b) => b.cumulativeScore - a.cumulativeScore)[0]
      if (topTeam?.squad?.members) {
        for (const member of topTeam.squad.members) {
          await this.prisma.award.create({
            data: {
              userId: member.userId,
              alleyId: tournament.alleyId,
              tournamentId: tournament.id,
              awardType: AwardType.TOURNAMENT_WIN,
              title: `${tournament.title} Champion`,
            },
          })
        }
      }
    } else {
      await this.prisma.tournament.update({
        where: { id: tournamentId },
        data: {
          currentRound: tournament.currentRound + 1,
          status: TournamentStatus.LIVE,
        },
      })
    }

    return this.getTournamentById(tournamentId)
  }

  private async recomputeTeamTotals(tournamentId: string) {
    const teams = await this.prisma.tournamentTeam.findMany({
      where: { tournamentId },
      include: { roundScores: true },
    })
    for (const team of teams) {
      const total = team.roundScores.reduce(
        (sum, r) => sum + r.roundScore + r.penaltyOrBonusPoints,
        0,
      )
      await this.prisma.tournamentTeam.update({
        where: { id: team.id },
        data: { cumulativeScore: total },
      })
    }
  }

  private serializeTournament(t: {
    id: string
    title: string
    alleyId: string
    organizerId: string
    assignedScorekeeperId: string | null
    format: string
    convertedToRrAtRound: number | null
    isCumulativeScoring: boolean
    currentRound: number
    status: string
    alley?: { id: string; name: string; city: string }
    assignedScorekeeper?: { id: string; fullName: string } | null
    teams: Array<{
      id: string
      tournamentId: string
      squadId: string | null
      teamName: string
      groupName: string | null
      isEliminated: boolean
      cumulativeScore: number
      roundScores: Array<{
        id: string
        tournamentId: string
        tournamentTeamId: string
        roundNumber: number
        roundScore: number
        penaltyOrBonusPoints: number
        adjustmentReason: string | null
      }>
    }>
    roundScores: Array<{
      id: string
      tournamentId: string
      tournamentTeamId: string
      roundNumber: number
      roundScore: number
      penaltyOrBonusPoints: number
      adjustmentReason: string | null
    }>
    matches?: Array<{
      participants: Array<{ strikesCount: number }>
    }>
  }) {
    const standings = computeTournamentStandings(
      t.teams.map((team) => ({
        teamId: team.id,
        teamName: team.teamName,
        groupName: team.groupName,
        isEliminated: team.isEliminated,
        roundRecords: team.roundScores.map((r) => ({
          roundNumber: r.roundNumber,
          roundScore: r.roundScore,
          penaltyOrBonusPoints: r.penaltyOrBonusPoints,
          adjustmentReason: r.adjustmentReason,
        })),
      })),
      t.isCumulativeScoring,
      t.currentRound,
    )

    const pairings = generateRoundRobinSchedule(
      t.teams.filter((team) => !team.isEliminated).map((team) => team.id),
    )

    const totalStrikes = (t.matches ?? []).reduce(
      (sum, m) => sum + m.participants.reduce((s, p) => s + p.strikesCount, 0),
      0,
    )

    return {
      ...t,
      alleyName: t.alley?.name,
      alleyCity: t.alley?.city,
      scorekeeperName: t.assignedScorekeeper?.fullName ?? null,
      totalStrikes,
      standings,
      pairings,
    }
  }
}
