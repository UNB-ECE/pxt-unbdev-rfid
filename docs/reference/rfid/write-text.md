# Write text to card

Store text on a card.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).writeText("hello")
```

## Parameters

* **text**: the text to store. Only the first 48 characters fit; shorter text
  is padded with spaces, which **card text** removes again.

## Usage notes

* The block **waits** until a card is on the reader, then writes. Your
  program does not continue until a card is tapped.
* Hold the card still until it finishes: on a mikroBUS socket the write takes
  about two seconds. A failed write is tried up to three times; if the card
  is taken away, **last problem** is **card moved**.
* Check **last problem** afterwards: **no problem** means the text was stored.
* Only data blocks 8, 9 and 10 are written. The blocks that hold the card's
  keys are never touched, so the card cannot be locked by this block.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
input.onButtonPressed(Button.AB, function () {
    basic.showString("TAP")
    rfidReader.writeText("hello")
    if (rfidReader.lastProblem() == UNBdevRFID.Problem.None) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
```

## See also

**card text**, **last problem**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
