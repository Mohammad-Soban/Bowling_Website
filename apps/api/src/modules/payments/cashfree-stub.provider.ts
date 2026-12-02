import { Injectable } from '@nestjs/common'
import type {
  CapturePaymentResult,
  CreateSplitPaymentLinkRequest,
  CreateSplitPaymentLinkResponse,
  PaymentProviderInterface,
} from './payments.interface'

@Injectable()
export class CashfreeStubProvider implements PaymentProviderInterface {
  readonly providerName = 'CASHFREE' as const

  async createSplitPaymentLink(
    input: CreateSplitPaymentLinkRequest,
  ): Promise<CreateSplitPaymentLinkResponse> {
    return {
      provider: 'CASHFREE',
      paymentLinkUrl: `/pay/split/${input.splitToken}`,
      externalLinkId: `cf_link_${input.splitToken.slice(0, 10)}`,
    }
  }

  async captureUpiPayment(referenceId: string): Promise<CapturePaymentResult> {
    return {
      provider: 'CASHFREE',
      gatewayTxnId: `CF_UPI_${referenceId.slice(0, 8).toUpperCase()}_${Date.now().toString().slice(-4)}`,
      status: 'PAID',
    }
  }
}
