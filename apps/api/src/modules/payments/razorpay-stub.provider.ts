import { Injectable } from '@nestjs/common'
import type {
  CapturePaymentResult,
  CreateSplitPaymentLinkRequest,
  CreateSplitPaymentLinkResponse,
  PaymentProviderInterface,
} from './payments.interface'

@Injectable()
export class RazorpayStubProvider implements PaymentProviderInterface {
  readonly providerName = 'RAZORPAY' as const

  async createSplitPaymentLink(
    input: CreateSplitPaymentLinkRequest,
  ): Promise<CreateSplitPaymentLinkResponse> {
    return {
      provider: 'RAZORPAY',
      paymentLinkUrl: `/pay/split/${input.splitToken}`,
      externalLinkId: `rzp_plink_${input.splitToken.slice(0, 10)}`,
    }
  }

  async captureUpiPayment(referenceId: string): Promise<CapturePaymentResult> {
    return {
      provider: 'RAZORPAY',
      gatewayTxnId: `RZP_UPI_${referenceId.slice(0, 8).toUpperCase()}_${Date.now().toString().slice(-4)}`,
      status: 'PAID',
    }
  }
}
