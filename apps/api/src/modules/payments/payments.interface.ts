export interface CreateSplitPaymentLinkRequest {
  bookingId: string
  splitToken: string
  payerName: string
  payerPhone: string
  amountDue: number
}

export interface CreateSplitPaymentLinkResponse {
  provider: 'CASHFREE' | 'RAZORPAY'
  paymentLinkUrl: string
  externalLinkId: string
}

export interface CapturePaymentResult {
  provider: 'CASHFREE' | 'RAZORPAY'
  gatewayTxnId: string
  status: 'PAID'
}

export interface PaymentProviderInterface {
  readonly providerName: 'CASHFREE' | 'RAZORPAY'
  createSplitPaymentLink(
    input: CreateSplitPaymentLinkRequest,
  ): Promise<CreateSplitPaymentLinkResponse>
  captureUpiPayment(referenceId: string, amount: number): Promise<CapturePaymentResult>
}
