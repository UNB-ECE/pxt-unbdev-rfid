# Last card ID

Read the ID of the last card the reader saw.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA).lastCardId()
```

## Returns

* The ID of the last card read, kept after the card is removed, or an empty
  text if no card has been read yet.

## Usage notes

This block does not scan; it only reports the last ID. Use it to show which
card was used last, for example after pressing a button.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
rfid.onCardDetected(function (cardId) {
    basic.showIcon(IconNames.Yes)
})
input.onButtonPressed(Button.AB, function () {
    basic.showString(rfid.lastCardId())
})
```

## See also

**card ID**, **on rfid card scanned**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
