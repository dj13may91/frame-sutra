export const TEST_PACK_LIST_PRICE_INR = 79;
export const TEST_PACK_PROMO_LABEL = 'Free for a limited time';

interface PriceTagProps {
  priceInr?: number;
  variant?: 'inline' | 'badge' | 'stacked';
  suffix?: string;
}

export function PriceTag({
  priceInr = TEST_PACK_LIST_PRICE_INR,
  variant = 'inline',
  suffix,
}: PriceTagProps) {
  if (variant === 'stacked') {
    return (
      <div className="price-promo-stacked">
        <div className="price-promo">
          <s className="mono price-strike" aria-label={`Regular price ${priceInr} rupees`}>
            ₹{priceInr}
          </s>
          <span className="pill pill-emerald price-free-pill">{TEST_PACK_PROMO_LABEL}</span>
        </div>
        {suffix && <div className="small muted">{suffix}</div>}
      </div>
    );
  }

  if (variant === 'badge') {
    return (
      <span className="pill pill-emerald price-promo">
        <s className="mono price-strike-on-pill" aria-label={`Regular price ${priceInr} rupees`}>
          ₹{priceInr}
        </s>
        <span>{TEST_PACK_PROMO_LABEL}</span>
      </span>
    );
  }

  return (
    <span className="price-promo">
      <s className="mono price-strike" aria-label={`Regular price ${priceInr} rupees`}>
        ₹{priceInr}
      </s>
      <span className="price-free-text">{TEST_PACK_PROMO_LABEL}</span>
      {suffix && <span className="muted"> · {suffix}</span>}
    </span>
  );
}
