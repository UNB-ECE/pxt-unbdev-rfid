# Card ID

Read the ID of the card on the reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).cardId()
```

## Returns

* The card's ID as 8 hexadecimal characters, for example **A1B2C3D4**, or an
  empty text when there is no card.

## Usage notes

Every card has its own ID, so you can compare it with a saved ID to recognise
a card. The ID is read, not written: it cannot be changed. Cards with a 7-byte
ID give an empty text and **last problem** **card not supported**.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
basic.forever(function () {
    let id = rfidReader.cardId()
    if (id != "") {
        basic.showString(id)
    }
    basic.pause(200)
})
```

## See also

**on rfidReader card scanned**, **last card ID**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
