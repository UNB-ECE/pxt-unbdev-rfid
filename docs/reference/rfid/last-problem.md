# Last problem

Find out whether the newest scan worked.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).lastProblem()
```

## Returns

* **no problem** — the scan worked, with or without a card.
* **reader not found** — the chip did not answer: check the wiring.
* **reader not answering** — the chip stopped answering part-way: check
  for a loose wire.
* **bad reading** — the card's answer was garbled three times in a row: hold the
  card flat and closer.
* **card not supported** — the card has a 7-byte ID.
* **card locked** — the card refused the factory key, so its text cannot be
  read or written.
* **card moved** — the card left the reader, or another card replaced it,
  before a text read or write finished: hold it still.
* **two cards at once** — two cards answered together: keep only one near
  the reader.

## Usage notes

This block does not scan; it reports on the newest scan, read, or write.
Text reads and writes are tried up to three times before a problem is
reported.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
basic.forever(function () {
    if (rfidReader.isCardPresent()) {
        basic.showIcon(IconNames.Yes)
    } else if (rfidReader.lastProblem() == UNBdevRFID.Problem.NotFound) {
        basic.showIcon(IconNames.No)
    } else {
        basic.clearScreen()
    }
    basic.pause(1000)
})
```

## See also

**problem**, **is rfidReader connected?**, **card ID**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
