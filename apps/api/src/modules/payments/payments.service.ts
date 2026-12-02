import { Injectable } from '@nestjs/common'
import { CashfreeStubProvider } from './cashfree-stub.provider'
import { RazorpayStubProvider } from './razorpay-stub.provider'
import type { PaymentProviderInterface } from './payments.interface'

@Injectable()
export class PaymentsService {
  constructor(
    private readonly cashfree: CashfreeStubProvider,
    private readonly razorpay: RazorpayStubProvider,
  ) {}

  getActiveProvider(preferred?: 'CASHFREE' | 'RAZORPAY'): PaymentProviderInterface {
    return preferred === 'RAZORPAY' ? this.razorpay : this.cashfree
  }
}
