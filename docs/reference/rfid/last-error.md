# Last problem

Find out whether the newest scan worked.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA).lastError()
```

## Returns

* **no problem** — the scan worked, with or without a card.
* **reader not found** — the chip did not answer: check the wiring.
* **no answer** — the chip stopped answering part-way: check for a loose wire.
* **bad read** — the card's answer was garbled, or two cards were on the
  reader.
* **card not supported** — the card has a 7-byte ID.
* **card locked** — the card's key is not the factory key, so its text
  cannot be read or written.

## Usage notes

This block does not scan; it reports on the newest scan.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
basic.forever(function () {
    rfid.cardPresent()
    if (rfid.lastError() == UNBdevRFID.ErrorCode.NotPresent) {
        basic.showIcon(IconNames.No)
    }
    basic.pause(1000)
})
```

## See also

**is rfid connected?**, **card ID**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
