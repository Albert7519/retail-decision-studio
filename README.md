# Retail Decision Studio

[Try the interactive demo](https://albert7519.github.io/projects/retail/)

An offline order desk for a fresh-food counter. **Choose a quantity, commit the order, then reconcile sales, waste and missed demand.** Open [index.html](index.html) locally. No sign-in, server, external service or customer data is involved.

![Expected contribution across order quantities](figure.svg)

## Try one evening

The example starts with 12 rice bowls. Six expire at 18:00. The sales price is ¥26, a new bowl costs ¥15, and disposal costs ¥2. With normal foot traffic the best order is **12**. Rain shifts it to **8**. A busy night shifts it to **15**. Order 12 and try early demand of 18 and late demand of 5. There are 17 sales, 7 wasted units and 6 missed units. More evening stock cannot solve the earlier shortage.

| Input | Rice bowl | Garden salad | Onigiri pair |
|---|---:|---:|---:|
| Early / late opportunities | 32 / 24 | 28 / 20 | 21 / 30 |
| Conversion under normal conditions | 52% | 44% | 48% |
| Price / unit cost in CNY | 26 / 15 | 32 / 19 | 9 / 4.5 |

[The engine](engine.js) enumerates two independent binomial demand distributions across all 55 order choices. Older inventory sells first. The new order arrives after early expiry. Equal expected contributions favour fewer units. The objective subtracts new purchases and disposal costs from sales. Opening cost is sunk. Unsold units have zero salvage value. Real stores can have correlated peaks and carryover.

## Role and scope

I led the group project and was the primary builder of a retail tool linking fresh-food orders, batch expiry, counts and reviews. This portfolio edition is a separate AI-assisted implementation using a two-window model and invented inputs. It excludes the team backend, accounts, feedback and deployment configuration. The example demonstrates decisions and accounting. Real savings have not been evaluated.

## Checks

Use Node.js 22 and Python 3.12. No packages are required.

```sh
node --test
python bundle.py --check
```

After editing the standalone source, run `python bundle.py`. Tests cover inventory conservation, time ordering, the optimum under zero starting stock, fee sensitivity and invalid inputs.

中文简介 · 用合成门店模拟订货、到期与关店复盘。先锁定订货量，再改变实际需求，区分到货前缺货与晚间订货过量。
