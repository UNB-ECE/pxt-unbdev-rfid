# Is a card on the reader?

Check whether a card is on the reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).isCardPresent()
```

## Returns

* **true** while a card is on the reader, **false** when there is none or the
  scan failed (see **last problem**).

## Usage notes

Each call scans for a card, which takes a few milliseconds when no card is
there. Hold the card flat, within about 3 cm.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
basic.forever(function () {
    if (rfidReader.isCardPresent()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.clearScreen()
    }
    basic.pause(200)
})
```

## See also

**card ID**, **on rfidReader card scanned**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
