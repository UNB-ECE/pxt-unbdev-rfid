# Card text

Read the text stored on the card that is on the reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA).readText()
```

## Returns

* The text on the card, up to 48 characters, or an empty text when there is
  no card, nothing was written yet, or the read failed (see **last problem**).

## Usage notes

* The text is kept in the card's data blocks 8, 9 and 10, and opened with the
  card's factory key. Text written by **write … to card on rfid** (or by the
  Brilliant Labs MFRC522 Click blocks) reads back here.
* A card whose key was changed gives **last problem** **card locked**.
* Hold the card still until the text appears: on a mikroBUS socket the read
  takes about a second. A failed read is tried up to three times; if the card
  is taken away, **last problem** is **card moved**.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
rfid.onCardDetected(function (cardId) {
    basic.showString(rfid.readText())
})
```

## See also

**write … to card on rfid**, **card ID**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
