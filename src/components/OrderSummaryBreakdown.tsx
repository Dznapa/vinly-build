'use client';

/* OrderSummaryBreakdown — the SHARED two-group order-summary breakdown rendered by
   BOTH the Cart Order Summary panel and the checkout "Consolidated Order Summary",
   so the two are visually identical and stay in sync.

   - "Due now" group: standard (Shop / Winemaker Spotlight) line items, then
     Subtotal (N bottles) / Shipping / Tax (rate) / bold "Due now" total.
   - "Already purchased" group: SESH/Ticker line items with the "Already purchased"
     tag, then the "Already purchased (N bottles)" subtotal + a short note.

   Presentation only — all figures come from the caller's splitOrderTotals result. */

import { type OrderSplit, taxAmount } from '@/lib/cartTotals';
import { type CartItem } from '@/context/CartContext';
import { formatTaxRate } from '@/lib/tax';
import { SESH_COPY } from '@/lib/seshCopy';
import styles from './OrderSummaryBreakdown.module.css';

const money = (n: number) => `$${n.toFixed(2)}`;
// Already-purchased (SESH/Ticker) prices are shown TAX-INCLUSIVE: bottle price + its
// tax (the tax that settles at window close), via the shared tax calc. There's no
// separate Tax line for this group.
const taxInclusive = (subtotal: number, rate: number) => subtotal + taxAmount(subtotal, rate);

export function OrderSummaryBreakdown({
  items,
  split,
  taxRate,
  blockTax = false,
}: {
  items: CartItem[];
  split: OrderSplit;
  taxRate: number;
  /** Billing only: hide Tax + Due-now total for a disallowed destination (block
      before tax). The cart never blocks (its address is always allowlisted). */
  blockTax?: boolean;
}) {
  const standardItems = items.filter((i) => !i.locked);
  const seshItems = items.filter((i) => i.locked);
  // ALL-DYNAMIC cart: no standard "due now" pool, so the reserved group carries the
  // itemized Subtotal / Shipping / Sales Tax breakdown (figures from splitOrderTotals,
  // matching what settles at window close). A MIXED cart keeps reserved info-only.
  const allDynamic = !split.hasStandard && split.hasReserved;

  return (
    <>
      {/* DUE NOW — standard (Shop / Winemaker Spotlight) items, charged now. */}
      {split.hasStandard && (
        <section className={styles.group}>
          <div className={styles.groupHead}>Due now</div>
          <div className={styles.itemList}>
            {standardItems.map((i) => (
              <div key={i.lineId} className={styles.item}>
                <div className={styles.itemName}>
                  {i.name}
                  <div className={styles.itemMeta}>
                    {i.meta ? `${i.meta} · ` : ''}Qty {i.qty}
                  </div>
                </div>
                <div className={styles.itemPrice}>{money(i.unitPrice * i.qty)}</div>
              </div>
            ))}
          </div>
          <div className={styles.rows}>
            <div className={styles.row}>
              <span>Subtotal ({split.dueNow.bottles} bottle{split.dueNow.bottles === 1 ? '' : 's'})</span>
              <span>{money(split.dueNow.subtotal)}</span>
            </div>
            <div className={styles.row}>
              <span>Shipping</span>
              {split.dueNow.shipping === 0 ? (
                <span className={styles.rowFree}>FREE</span>
              ) : (
                <span>{money(split.dueNow.shipping)}</span>
              )}
            </div>
            {!blockTax && (
              <div className={styles.row}>
                <span>Tax ({formatTaxRate(taxRate)})</span>
                <span>{money(split.dueNow.tax)}</span>
              </div>
            )}
          </div>
          {!blockTax && (
            <div className={styles.totalRow}>
              <span>Due now</span>
              <span>{money(split.dueNow.total)}</span>
            </div>
          )}
        </section>
      )}

      {/* ALREADY PURCHASED — SESH/Ticker reservations, info only. */}
      {split.hasReserved && (
        <section className={styles.group}>
          <div className={styles.groupHead}>{SESH_COPY.groupHead}</div>
          <div className={styles.itemList}>
            {seshItems.map((i) => (
              <div key={i.lineId} className={styles.item}>
                <div className={styles.itemName}>
                  {i.name}
                  <div className={styles.itemMeta}>
                    {i.meta ? `${i.meta} · ` : ''}Qty {i.qty} ·{' '}
                    <span className={styles.reservedTag}>
                      <i className="fa-solid fa-circle-check" aria-hidden /> {SESH_COPY.badge}
                    </span>
                  </div>
                </div>
                {/* All-dynamic: per-line PRE-TAX so the itemized Subtotal/Tax below foots.
                    Mixed: tax-inclusive (shipping/tax are shown once in the Due-now group). */}
                <div className={styles.itemPrice}>
                  {money(allDynamic ? i.unitPrice * i.qty : taxInclusive(i.unitPrice * i.qty, taxRate))}
                </div>
              </div>
            ))}
          </div>
          {allDynamic ? (
            // ALL-DYNAMIC: reserved is the only pool → full itemized Subtotal / Shipping /
            // Sales Tax / Order total (the amount that settles at window close). Shipping
            // follows the cart-wide free-shipping rule (FREE at 6+, flat otherwise).
            <>
              <div className={styles.rows}>
                <div className={styles.row}>
                  <span>Subtotal ({split.reserved.bottles} bottle{split.reserved.bottles === 1 ? '' : 's'})</span>
                  <span>{money(split.reserved.subtotal)}</span>
                </div>
                <div className={styles.row}>
                  <span>Shipping</span>
                  {split.reserved.shipping === 0 ? (
                    <span className={styles.rowFree}>FREE</span>
                  ) : (
                    <span>{money(split.reserved.shipping)}</span>
                  )}
                </div>
                {!blockTax && (
                  <div className={styles.row}>
                    <span>Sales Tax ({formatTaxRate(taxRate)})</span>
                    <span>{money(split.reserved.tax)}</span>
                  </div>
                )}
              </div>
              {!blockTax && (
                <div className={styles.totalRow}>
                  <span>Order total</span>
                  <span>{money(split.reserved.total)}</span>
                </div>
              )}
              {/* All-dynamic: these bottles ARE the displayed total, so point to the
                  itemized breakdown above rather than "not part of this total". */}
              <p className={styles.reservedNote}>
                {split.reserved.bottles} already-purchased bottle{split.reserved.bottles === 1 ? '' : 's'} — detailed above.
              </p>
            </>
          ) : (
            <>
              <div className={styles.rows}>
                <div className={styles.row}>
                  <span>{SESH_COPY.subtotalLabel} ({split.reserved.bottles} bottle{split.reserved.bottles === 1 ? '' : 's'})</span>
                  <span>{money(taxInclusive(split.reserved.subtotal, taxRate))}</span>
                </div>
              </div>
              <p className={styles.reservedTaxNote}>Prices include tax.</p>
              <p className={styles.reservedNote}>
                {split.reserved.bottles} already-purchased bottle{split.reserved.bottles === 1 ? '' : 's'} — not part of this total.
              </p>
            </>
          )}
        </section>
      )}
    </>
  );
}

export default OrderSummaryBreakdown;
