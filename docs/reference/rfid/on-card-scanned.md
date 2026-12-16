# On card scanned

Run code once each time a card is placed on the reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).onCardScanned(function (cardId) {})
```

## Parameters

* **handler**: the code to run. Drag the **cardId** variable out of the block
  to use the card's ID inside it.

## Usage notes

* Put the create block in **on start**. This event is set up after **on
  start** finishes.
* The reader is scanned every 200 ms in the background. The event runs
  **once** when a card arrives, or when a different card is swapped in. The
  card counts as removed after two empty scans.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
rfidReader.onCardScanned(function (cardId) {
    music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

## See also

**card ID**, **last card ID**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
