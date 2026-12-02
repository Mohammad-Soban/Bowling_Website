import { Global, Module } from '@nestjs/common'
import { CashfreeStubProvider } from './cashfree-stub.provider'
import { RazorpayStubProvider } from './razorpay-stub.provider'
import { PaymentsService } from './payments.service'

@Global()
@Module({
  providers: [CashfreeStubProvider, RazorpayStubProvider, PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
