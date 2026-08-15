# POS

A retail point-of-sale system: a single register where a cashier selects items and completes a sale.

## Language

**Sale**:
The transaction a cashier builds by adding items and completes by taking payment. Requires at least one Line before it can be paid. Not complete until a Payment has been recorded against it, at which point it is timestamped. Only one Sale can be in progress at a time. An in-progress Sale can be abandoned before payment, which resets the register with no record kept — an abandoned Sale is never persisted. Canonical term for what other systems might call an order, transaction, or ticket.
_Avoid_: Order, Transaction, Ticket, Cart

**Item**:
A catalog-backed product that can be added to a Sale, with a name and price defined ahead of time.
_Avoid_: Product, SKU

**Line**:
The entry on a Sale representing one Item and the quantity of it added. Selecting an Item already on the Sale increases the quantity on its existing Line rather than creating a duplicate. A Line's price may be zero. In this version, Lines can only be added — there is no removing an Item or decreasing its quantity.
_Avoid_: Line item, Cart line, Order line

**Total**:
The sum of price × quantity across every Line on a Sale. No tax or discount is applied in this version.
_Avoid_: Subtotal, Grand total

**Payment**:
The record that marks a Sale as complete. In this version, Payment does not track an amount tendered or change due — it simply confirms the Sale's Total was received in cash.
_Avoid_: Transaction, Charge

**Receipt**:
A human-readable description of a completed Sale — its Lines, Total, timestamp, and Cashier. It is generated from the Sale's own data, not a separately stored record with its own identity.
_Avoid_: Invoice, Ticket printout

**Cashier**:
The name shown on a Receipt as having rung up the Sale. In this version it is a fixed constant value, not tied to a login or identity system.
_Avoid_: Employee, User, Operator
