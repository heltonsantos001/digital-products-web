import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { orderBumpService } from '../services/orderBump.service';
import { getErrorMessage } from '../services/api';
import {
  AcceptedOrderBumpSelection,
  CheckoutOrderItemInput,
  OrderBumpPricingSummary,
  PublicOrderBumpOffer,
  ValidatedAcceptedOrderBump,
} from '../types';

export interface OrderBumpFeedback {
  type: 'success' | 'error' | 'warning';
  message: string;
}

interface UseOrderBumpsReturn {
  eligibleOffers: PublicOrderBumpOffer[];
  acceptedOffers: ValidatedAcceptedOrderBump[];
  pricing: OrderBumpPricingSummary | null;
  rotationIntervalSeconds: number;
  loadingOffers: boolean;
  mutatingOfferId: number | null;
  feedback: OrderBumpFeedback | null;
  clearFeedback: () => void;
  acceptOffer: (offerId: number, quantity?: number) => Promise<boolean>;
  removeOffer: (offerId: number) => Promise<boolean>;
  refreshOffers: () => Promise<void>;
  acceptedSelections: AcceptedOrderBumpSelection[];
}

export function useOrderBumps(
  checkoutItems: CheckoutOrderItemInput[],
  enabled: boolean = true
): UseOrderBumpsReturn {
  const [eligibleOffers, setEligibleOffers] = useState<PublicOrderBumpOffer[]>([]);
  const [acceptedOffers, setAcceptedOffers] = useState<ValidatedAcceptedOrderBump[]>([]);
  const [pricing, setPricing] = useState<OrderBumpPricingSummary | null>(null);
  const [rotationIntervalSeconds, setRotationIntervalSeconds] = useState<number>(5);
  const [loadingOffers, setLoadingOffers] = useState<boolean>(false);
  const [mutatingOfferId, setMutatingOfferId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<OrderBumpFeedback | null>(null);

  const itemsKey = useMemo(() => JSON.stringify(checkoutItems), [checkoutItems]);
  const acceptedRef = useRef<ValidatedAcceptedOrderBump[]>(acceptedOffers);
  acceptedRef.current = acceptedOffers;

  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const syncWithServer = useCallback(
    async (items: CheckoutOrderItemInput[], selections: AcceptedOrderBumpSelection[]) => {
      if (!enabled || items.length === 0) {
        setEligibleOffers([]);
        setAcceptedOffers([]);
        setPricing(null);
        setLoadingOffers(false);
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;

      setLoadingOffers(true);

      try {
        if (selections.length === 0) {
          const res = await orderBumpService.getCheckoutOffers({
            items,
            signal: controller.signal,
          });
          if (seq !== requestSeqRef.current) return;

          setEligibleOffers(res.offers || []);
          setAcceptedOffers([]);
          setRotationIntervalSeconds(res.rotation_interval_seconds || 5);
          setPricing(
            res.cart_summary
              ? {
                  items_subtotal: res.cart_summary.items_subtotal,
                  items_subtotal_cents: res.cart_summary.items_subtotal_cents,
                  order_bumps_original_subtotal: 0,
                  order_bumps_original_subtotal_cents: 0,
                  order_bumps_subtotal: 0,
                  order_bumps_subtotal_cents: 0,
                  order_bumps_savings: 0,
                  order_bumps_savings_cents: 0,
                  total_amount: res.cart_summary.items_subtotal,
                  total_amount_cents: res.cart_summary.items_subtotal_cents,
                  currency: res.cart_summary.currency || 'BRL',
                }
              : null
          );
          return;
        }

        // Re-validate previously accepted offers against updated cart items
        try {
          const validated = await orderBumpService.validateCheckoutOffers(
            { items, accepted_offers: selections },
            controller.signal
          );
          if (seq !== requestSeqRef.current) return;

          setAcceptedOffers(validated.accepted_offers || []);
          setEligibleOffers(validated.eligible_offers || []);
          setRotationIntervalSeconds(validated.rotation_interval_seconds || 5);
          setPricing(validated.pricing || null);
        } catch (validationErr) {
          if (controller.signal.aborted || seq !== requestSeqRef.current) return;

          const reason = getErrorMessage(validationErr);

          // Try preserving any individually still-valid offers when multiple were selected
          const survivingSelections: AcceptedOrderBumpSelection[] = [];
          if (selections.length > 1) {
            for (const candidate of selections) {
              try {
                await orderBumpService.validateCheckoutOffers(
                  { items, accepted_offers: [...survivingSelections, candidate] },
                  controller.signal
                );
                survivingSelections.push(candidate);
              } catch {
                // Skip invalid candidate
              }
            }
          }

          if (controller.signal.aborted || seq !== requestSeqRef.current) return;

          if (survivingSelections.length > 0) {
            const revalidated = await orderBumpService.validateCheckoutOffers(
              { items, accepted_offers: survivingSelections },
              controller.signal
            );
            if (seq !== requestSeqRef.current) return;
            setAcceptedOffers(revalidated.accepted_offers || []);
            setEligibleOffers(revalidated.eligible_offers || []);
            setRotationIntervalSeconds(revalidated.rotation_interval_seconds || 5);
            setPricing(revalidated.pricing || null);
          } else {
            const fallback = await orderBumpService.getCheckoutOffers({
              items,
              signal: controller.signal,
            });
            if (seq !== requestSeqRef.current) return;
            setAcceptedOffers([]);
            setEligibleOffers(fallback.offers || []);
            setRotationIntervalSeconds(fallback.rotation_interval_seconds || 5);
            setPricing(
              fallback.cart_summary
                ? {
                    items_subtotal: fallback.cart_summary.items_subtotal,
                    items_subtotal_cents: fallback.cart_summary.items_subtotal_cents,
                    order_bumps_original_subtotal: 0,
                    order_bumps_original_subtotal_cents: 0,
                    order_bumps_subtotal: 0,
                    order_bumps_subtotal_cents: 0,
                    order_bumps_savings: 0,
                    order_bumps_savings_cents: 0,
                    total_amount: fallback.cart_summary.items_subtotal,
                    total_amount_cents: fallback.cart_summary.items_subtotal_cents,
                    currency: fallback.cart_summary.currency || 'BRL',
                  }
                : null
            );
          }

          setFeedback({
            type: 'warning',
            message: `Alteramos suas ofertas adicionais após atualização no carrinho: ${reason}`,
          });
        }
      } catch (err) {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setFeedback({
          type: 'error',
          message: getErrorMessage(err),
        });
      } finally {
        if (seq === requestSeqRef.current) {
          setLoadingOffers(false);
        }
      }
    },
    [enabled]
  );

  useEffect(() => {
    const parsedItems: CheckoutOrderItemInput[] = JSON.parse(itemsKey);
    const currentSelections: AcceptedOrderBumpSelection[] = acceptedRef.current.map((o) => ({
      offer_id: o.offer_id,
      quantity: o.quantity,
    }));
    syncWithServer(parsedItems, currentSelections);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, enabled]);

  const refreshOffers = useCallback(async () => {
    const parsedItems: CheckoutOrderItemInput[] = JSON.parse(itemsKey);
    const currentSelections: AcceptedOrderBumpSelection[] = acceptedRef.current.map((o) => ({
      offer_id: o.offer_id,
      quantity: o.quantity,
    }));
    await syncWithServer(parsedItems, currentSelections);
  }, [itemsKey, syncWithServer]);

  const acceptOffer = useCallback(
    async (offerId: number, quantity: number = 1): Promise<boolean> => {
      if (mutatingOfferId !== null || checkoutItems.length === 0) return false;

      setMutatingOfferId(offerId);
      setFeedback(null);

      const currentSelections: AcceptedOrderBumpSelection[] = acceptedRef.current.map((o) => ({
        offer_id: o.offer_id,
        quantity: o.quantity,
      }));
      const existingIndex = currentSelections.findIndex((o) => o.offer_id === offerId);
      const nextSelections =
        existingIndex >= 0
          ? currentSelections.map((o, idx) =>
              idx === existingIndex ? { ...o, quantity: o.quantity + quantity } : o
            )
          : [...currentSelections, { offer_id: offerId, quantity }];

      try {
        const validated = await orderBumpService.validateCheckoutOffers({
          items: checkoutItems,
          accepted_offers: nextSelections,
        });

        setAcceptedOffers(validated.accepted_offers || []);
        setEligibleOffers(validated.eligible_offers || []);
        setRotationIntervalSeconds(validated.rotation_interval_seconds || 5);
        setPricing(validated.pricing || null);
        setFeedback({
          type: 'success',
          message: 'Oferta especial adicionada ao seu pedido!',
        });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: getErrorMessage(err),
        });
        return false;
      } finally {
        setMutatingOfferId(null);
      }
    },
    [checkoutItems, mutatingOfferId]
  );

  const removeOffer = useCallback(
    async (offerId: number): Promise<boolean> => {
      if (mutatingOfferId !== null || checkoutItems.length === 0) return false;

      setMutatingOfferId(offerId);
      setFeedback(null);

      const nextSelections: AcceptedOrderBumpSelection[] = acceptedRef.current
        .filter((o) => o.offer_id !== offerId)
        .map((o) => ({
          offer_id: o.offer_id,
          quantity: o.quantity,
        }));

      try {
        const validated = await orderBumpService.validateCheckoutOffers({
          items: checkoutItems,
          accepted_offers: nextSelections,
        });

        setAcceptedOffers(validated.accepted_offers || []);
        setEligibleOffers(validated.eligible_offers || []);
        setRotationIntervalSeconds(validated.rotation_interval_seconds || 5);
        setPricing(validated.pricing || null);
        setFeedback({
          type: 'success',
          message: 'Oferta removida do seu pedido.',
        });
        return true;
      } catch (err) {
        setFeedback({
          type: 'error',
          message: getErrorMessage(err),
        });
        return false;
      } finally {
        setMutatingOfferId(null);
      }
    },
    [checkoutItems, mutatingOfferId]
  );

  const acceptedSelections = useMemo<AcceptedOrderBumpSelection[]>(
    () =>
      acceptedOffers.map((o) => ({
        offer_id: o.offer_id,
        quantity: o.quantity,
      })),
    [acceptedOffers]
  );

  return {
    eligibleOffers,
    acceptedOffers,
    pricing,
    rotationIntervalSeconds,
    loadingOffers,
    mutatingOfferId,
    feedback,
    clearFeedback,
    acceptOffer,
    removeOffer,
    refreshOffers,
    acceptedSelections,
  };
}
