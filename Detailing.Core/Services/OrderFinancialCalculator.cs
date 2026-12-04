using Detailing.Core.Entities;

namespace Detailing.Core.Services;

public static class OrderFinancialCalculator
{
    public static void ValidatePartnerSplit(decimal p1, decimal p2, decimal p3, decimal reserve)
    {
        if (p1 < 0 || p2 < 0 || p3 < 0 || reserve < 0)
            throw new ArgumentException("Проценты распределения прибыли не могут быть отрицательными");

        var sum = p1 + p2 + p3 + reserve;
        if (Math.Abs(sum - 100m) > 0.01m)
            throw new ArgumentException($"Сумма долей партнёров и кубышки должна быть равна 100% (сейчас {sum:F2}%)");
    }

    public static void RecalculateOrder(
        Order order,
        decimal acquiringFeePercent,
        decimal? explicitInventoryItemsCost = null)
    {
        var services = order.Orderservices.ToList();
        var allWorkers = order.Orderworkers.ToList();

        decimal servicesSum = services.Sum(s => s.CustomPrice);
        decimal totalAmount = servicesSum + (order.OverheadAmount ?? 0m);
        decimal totalAcquiringFee = Math.Round(totalAmount * (acquiringFeePercent / 100m), 2);

        foreach (var os in services)
        {
            if (os.IsManualConsumables)
            {
                os.ConsumablesPercent = os.CustomPrice > 0
                    ? Math.Round(os.ConsumablesCost / os.CustomPrice * 100m, 2)
                    : 0m;
            }
            else
            {
                os.ConsumablesCost = Math.Round(os.CustomPrice * (os.ConsumablesPercent / 100m), 2);
            }

            os.AcquiringFeeAmount = Math.Round(os.CustomPrice * (acquiringFeePercent / 100m), 2);
            decimal serviceBase = Math.Max(0m, os.CustomPrice - os.ConsumablesCost - os.AcquiringFeeAmount);

            var serviceWorkers = allWorkers
                .Where(w => w.OrderServiceId.HasValue && w.OrderServiceId.Value == os.Id)
                .ToList();

            decimal serviceWorkersTotal = CalculateServiceWorkers(os, serviceWorkers, serviceBase);
            decimal distributable = Math.Max(0m, serviceBase - serviceWorkersTotal);

            DistributeServiceProfit(os, distributable);
        }

        decimal inventoryCost = explicitInventoryItemsCost ??
            (order.Orderinventoryusages.Sum(oiu => (oiu.InventoryItem?.CostPrice ?? 0m) * oiu.QuantityUsed)
             + (order.ManualConsumablesCost ?? 0m));

        decimal consumablesFromServices = services.Sum(s => s.ConsumablesCost);
        decimal totalCost = consumablesFromServices + inventoryCost;

        // Обратная совместимость: работники, привязанные к заказу без конкретной услуги
        var legacyWorkers = allWorkers.Where(w => !w.OrderServiceId.HasValue).ToList();
        if (legacyWorkers.Count > 0)
        {
            decimal legacyBase = Math.Max(0m, totalAmount - totalCost - totalAcquiringFee);
            foreach (var ow in legacyWorkers)
            {
                if (ow.PaymentType == "Fixed" && ow.FixedAmount.HasValue && ow.FixedAmount.Value > 0)
                {
                    ow.EarnedAmount = ow.FixedAmount.Value;
                }
                else if (ow.CommissionPercent.HasValue && ow.CommissionPercent.Value > 0)
                {
                    ow.EarnedAmount = Math.Round(legacyBase * (ow.CommissionPercent.Value / 100m), 2);
                }
                else
                {
                    ow.EarnedAmount = 0m;
                }
            }
        }

        decimal totalWorkersEarned = allWorkers.Sum(w => w.EarnedAmount ?? 0m);

        order.TotalAmount = totalAmount;
        order.TotalCost = totalCost;
        order.AcquiringFee = totalAcquiringFee;
        order.Profit = totalAmount - totalCost - totalAcquiringFee - totalWorkersEarned;
    }

    private static decimal CalculateServiceWorkers(
        Entities.OrderService os,
        List<OrderWorker> serviceWorkers,
        decimal serviceBase)
    {
        if (serviceWorkers.Count == 0)
            return 0m;

        bool allPercent = serviceWorkers.All(w => (w.PaymentType ?? "Percent") != "Fixed");
        if (os.WorkerSplitMode == "Equal" && allPercent)
        {
            decimal totalPool = Math.Round(serviceBase * (os.TotalWorkerPercent / 100m), 2);
            int count = serviceWorkers.Count;
            decimal perWorkerPercent = Math.Round(os.TotalWorkerPercent / count, 2);
            decimal baseAmount = Math.Round(totalPool / count, 2);
            decimal assigned = 0m;

            for (int i = 0; i < count; i++)
            {
                var ow = serviceWorkers[i];
                ow.PaymentType = "Percent";
                ow.CommissionPercent = perWorkerPercent;

                if (i == count - 1)
                {
                    ow.EarnedAmount = totalPool - assigned;
                }
                else
                {
                    ow.EarnedAmount = baseAmount;
                    assigned += baseAmount;
                }
            }

            return totalPool;
        }

        decimal total = 0m;
        foreach (var ow in serviceWorkers)
        {
            if (ow.PaymentType == "Fixed" && ow.FixedAmount.HasValue && ow.FixedAmount.Value > 0)
            {
                ow.EarnedAmount = ow.FixedAmount.Value;
            }
            else if (ow.CommissionPercent.HasValue && ow.CommissionPercent.Value > 0)
            {
                ow.EarnedAmount = Math.Round(serviceBase * (ow.CommissionPercent.Value / 100m), 2);
            }
            else
            {
                ow.EarnedAmount = 0m;
            }
            total += ow.EarnedAmount.Value;
        }

        return total;
    }

    private static void DistributeServiceProfit(Entities.OrderService os, decimal distributable)
    {
        os.ReserveAmount = Math.Round(distributable * (os.ReservePercent / 100m), 2);
        os.P1Amount = Math.Round(distributable * (os.P1Percent / 100m), 2);
        os.P2Amount = Math.Round(distributable * (os.P2Percent / 100m), 2);
        os.P3Amount = Math.Round(distributable * (os.P3Percent / 100m), 2);

        decimal pctSum = os.P1Percent + os.P2Percent + os.P3Percent + os.ReservePercent;
        if (Math.Abs(pctSum - 100m) > 0.01m)
            return;

        decimal diff = distributable - (os.ReserveAmount + os.P1Amount + os.P2Amount + os.P3Amount);
        if (diff == 0m)
            return;

        // Корректируем копейку округления на самую крупную ненулевую долю
        if (os.P1Percent >= os.P2Percent && os.P1Percent >= os.P3Percent && os.P1Percent >= os.ReservePercent && os.P1Percent > 0)
            os.P1Amount += diff;
        else if (os.P2Percent >= os.P3Percent && os.P2Percent >= os.ReservePercent && os.P2Percent > 0)
            os.P2Amount += diff;
        else if (os.P3Percent >= os.ReservePercent && os.P3Percent > 0)
            os.P3Amount += diff;
        else if (os.ReservePercent > 0)
            os.ReserveAmount += diff;
    }
}
