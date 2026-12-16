# Last card ID

Read the ID of the last card the reader saw.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).lastCardId()
```

## Returns

* The ID of the last card read, kept after the card is removed, or an empty
  text if no card has been read yet.

## Usage notes

This block does not scan; it only reports the last ID. Use it to show which
card was used last, for example after pressing a button.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
rfidReader.onCardScanned(function (cardId) {
    basic.showIcon(IconNames.Yes)
})
input.onButtonPressed(Button.AB, function () {
    basic.showString(rfidReader.lastCardId())
})
```

## See also

**card ID**, **on rfidReader card scanned**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
