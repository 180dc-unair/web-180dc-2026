<?php

namespace App\Services;

use App\Models\PaymentMethod;
use App\Repositories\Contracts\PaymentMethodRepositoryInterface;
use App\Services\Payments\PaymentGatewayFactory;
use Illuminate\Database\Eloquent\Collection;
use InvalidArgumentException;

class PaymentMethodService
{
    public function __construct(
        private readonly PaymentMethodRepositoryInterface $paymentMethodRepository,
        private readonly PaymentGatewayFactory $gatewayFactory,
    ) {
        //
    }

    /**
     * Active methods whose gateway is configured; methods that would fail on use are not offered.
     *
     * @return Collection<int, PaymentMethod>
     */
    public function allActive(): Collection
    {
        return $this->paymentMethodRepository->allActive()
            ->filter(fn (PaymentMethod $method) => $this->isUsable($method))
            ->values();
    }

    private function isUsable(PaymentMethod $method): bool
    {
        try {
            return $this->gatewayFactory->make($method->gateway)->isAvailable();
        } catch (InvalidArgumentException) {
            return false;
        }
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Collection<int, PaymentMethod>
     */
    public function all(array $filters = []): Collection
    {
        return $this->paymentMethodRepository->all($filters);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): PaymentMethod
    {
        return $this->paymentMethodRepository->create($data);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(PaymentMethod $paymentMethod, array $data): PaymentMethod
    {
        if ($this->paymentMethodRepository->hasPayments($paymentMethod) && (isset($data['gateway']) || isset($data['code']))) {
            abort(409, 'Used payment method code and gateway cannot be changed.');
        }

        return $this->paymentMethodRepository->update($paymentMethod, $data);
    }

    public function delete(PaymentMethod $paymentMethod): void
    {
        if ($this->paymentMethodRepository->hasPayments($paymentMethod)) {
            abort(409, 'Cannot delete payment method that has been used by payments.');
        }

        $this->paymentMethodRepository->delete($paymentMethod);
    }
}
