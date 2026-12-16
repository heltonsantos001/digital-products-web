import type { CheckoutOrderItemInput } from './index';

export type OrderBumpStatus = 'active' | 'inactive';
export type OrderBumpTriggerMode = 'any' | 'all';
export type OrderBumpDiscountType = 'percentage' | 'fixed';

export interface OrderBumpTriggerItem {
  id?: number;
  trigger_type: 'product' | 'kit';
  product_id: number | null;
  kit_id: number | null;
  product_name?: string | null;
  product_price?: number | null;
  product_status?: string | null;
  kit_name?: string | null;
  kit_price?: number | null;
  kit_status?: string | null;
}

export interface OrderBumpOfferEligibilityRules {
  required_product_ids?: number[];
  required_kit_ids?: number[];
  required_trigger_mode?: 'any' | 'all';
  excluded_product_ids?: number[];
  min_cart_total_cents?: number | null;
  min_cart_total?: number | null;
  allow_if_in_cart?: boolean;
}

export interface AdminOrderBumpOffer {
  id: number;
  uuid: string;
  campaign_id: number;
  offered_product_id: number;
  product_name: string;
  product_slug: string;
  product_description: string;
  product_thumbnail_url: string | null;
  product_preview_image_1: string | null;
  product_preview_image_2: string | null;
  product_type: string;
  product_status: string;
  has_digital_file: boolean;
  original_price: number;
  original_price_cents: number;
  discount_type: OrderBumpDiscountType;
  discount_value: number;
  discount_value_cents: number | null;
  discount_percentage: number;
  promotional_price: number | null;
  promotional_price_cents: number | null;
  savings_amount: number;
  savings_amount_cents: number;
  display_order: number;
  status: OrderBumpStatus;
  max_quantity: number;
  allow_if_in_cart: boolean;
  min_cart_total: number | null;
  min_cart_total_cents: number | null;
  eligibility_rules: OrderBumpOfferEligibilityRules;
  created_at: string;
  updated_at: string;
}

export interface AdminOrderBumpCampaign {
  id: number;
  uuid: string;
  name: string;
  internal_description: string | null;
  status: OrderBumpStatus;
  trigger_mode: OrderBumpTriggerMode;
  starts_at: string | null;
  ends_at: string | null;
  rotation_interval_seconds: number;
  max_offers_per_order: number | null;
  created_by_admin_id: number | null;
  created_at: string;
  updated_at: string;
  triggers: OrderBumpTriggerItem[];
  offers: AdminOrderBumpOffer[];
}

export interface OrderBumpTriggerInput {
  trigger_type: 'product' | 'kit';
  product_id?: number;
  kit_id?: number;
}

export interface OrderBumpOfferInput {
  id?: number;
  offered_product_id: number;
  discount_type: OrderBumpDiscountType;
  discount_value: number;
  promotional_price?: number | null;
  display_order: number;
  status: OrderBumpStatus;
  max_quantity: number;
  allow_if_in_cart: boolean;
  min_cart_total?: number | null;
  eligibility_rules?: {
    required_product_ids?: number[];
    required_kit_ids?: number[];
    required_trigger_mode?: 'any' | 'all';
    excluded_product_ids?: number[];
    min_cart_total?: number | null;
    allow_if_in_cart?: boolean;
  };
}

export interface SaveOrderBumpCampaignInput {
  name: string;
  internal_description?: string | null;
  status: OrderBumpStatus;
  trigger_mode: OrderBumpTriggerMode;
  starts_at?: string | null;
  ends_at?: string | null;
  rotation_interval_seconds: number;
  max_offers_per_order?: number | null;
  triggers: OrderBumpTriggerInput[];
  offers: OrderBumpOfferInput[];
}

export interface PublicOrderBumpOffer {
  offer_id: number;
  offer_uuid: string;
  campaign_id: number;
  campaign_uuid: string;
  campaign_name: string;
  rotation_interval_seconds: number;
  display_order: number;
  max_quantity: number;
  allow_if_in_cart: boolean;
  product: {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    description: string;
    thumbnail_url: string | null;
    preview_image_1: string | null;
    preview_image_2: string | null;
    product_type: string;
  };
  original_price: number;
  original_price_cents: number;
  promotional_price: number;
  promotional_price_cents: number;
  discount_type: OrderBumpDiscountType;
  discount_value: number;
  discount_percentage: number;
  savings_amount: number;
  savings_amount_cents: number;
}

export interface AcceptedOrderBumpSelection {
  offer_id: number;
  quantity: number;
}

export interface ValidatedAcceptedOrderBump {
  offer_id: number;
  offer_uuid: string;
  campaign_id: number;
  campaign_uuid: string;
  campaign_name: string;
  product_id: number;
  product_name: string;
  product_type: string;
  thumbnail_url: string | null;
  original_price: number;
  original_price_cents: number;
  promotional_price: number;
  promotional_price_cents: number;
  discount_type: OrderBumpDiscountType;
  discount_value: number;
  discount_percentage: number;
  discount_amount: number;
  discount_amount_cents: number;
  savings_amount: number;
  savings_amount_cents: number;
  quantity: number;
  subtotal: number;
  subtotal_cents: number;
}

export interface OrderBumpPricingSummary {
  items_subtotal: number;
  items_subtotal_cents: number;
  order_bumps_original_subtotal: number;
  order_bumps_original_subtotal_cents: number;
  order_bumps_subtotal: number;
  order_bumps_subtotal_cents: number;
  order_bumps_savings: number;
  order_bumps_savings_cents: number;
  total_amount: number;
  total_amount_cents: number;
  currency: 'BRL';
}

export interface CheckoutOrderBumpsResponse {
  rotation_interval_seconds: number;
  offers: PublicOrderBumpOffer[];
  cart_summary: {
    items_subtotal: number;
    items_subtotal_cents: number;
    currency: 'BRL';
  };
}

export interface ValidateOrderBumpsRequest {
  items: CheckoutOrderItemInput[];
  accepted_offers: AcceptedOrderBumpSelection[];
}

export interface ValidateOrderBumpsResponse {
  valid: boolean;
  rotation_interval_seconds: number;
  accepted_offers: ValidatedAcceptedOrderBump[];
  eligible_offers: PublicOrderBumpOffer[];
  pricing: OrderBumpPricingSummary;
}

export interface OrderOrderBumpSnapshot {
  uuid: string;
  campaign_id: number | null;
  offer_id: number | null;
  product_id: number;
  campaign_name: string;
  product_name: string;
  original_price: number;
  original_price_cents: number;
  discount_type: OrderBumpDiscountType;
  discount_percentage: number | null;
  discount_amount: number;
  discount_amount_cents: number;
  final_price: number;
  final_price_cents: number;
  quantity: number;
  total_price: number;
  total_price_cents: number;
}
