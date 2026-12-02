# RFID reader (RC522)

The RC522 is a blue reader board for **13.56 MHz RFID cards and key fobs**,
usually sold with a white card and a blue fob. Hold a card on the reader and
the extension reads its **unique ID**, a code like `A1B2C3D4` that is
different for every card. Use it for door locks, attendance, or "tap to
start".

* Supported: the cards and fobs that come with RC522 kits (**MIFARE
  Classic**, 4-byte ID).
* Reported as **unsupported card**: cards with a 7-byte ID, such as many NFC
  stickers and phones.
* Not included: reading or writing the card's memory.

The reader talks **SPI**, using the micro:bit's own SPI pins on the board's
**micro:bit I/O header**. It does not use the mikroBUS sockets: their SPI
lines go to the board's controller chip, not to the micro:bit.

## Connect the reader

The RC522 module has eight pins: **SDA, SCK, MOSI, MISO, IRQ, GND, RST,
3.3V**. Use female-to-female jumper wires to the **micro:bit I/O header
(#13)**, and the screw terminals for the rest:

| RC522 pin | Connects to | micro:bit pin |
|---|---|---|
| **SDA** (chip select) | **P8** screw terminal | P8 |
| **SCK** | I/O header pin **12** (SPI_EXT_SCK) | P13 |
| **MISO** | I/O header pin **11** (SPI_EXT_MISO) | P14 |
| **MOSI** | I/O header pin **14** (SPI_EXT_MOSI) | P15 |
| **IRQ** | not connected | |
| **GND** | I/O header pin **9** (GND), or the **GND** terminal | |
| **RST** | **3.3V** screw terminal | |
| **3.3V** | I/O header pin **15** (+3V3) | |

* **3.3V only.** Never connect the RC522 to **+5V** (I/O header pin 6): it
  is not 5 V tolerant.
* **RST** must be held at 3.3V, or the reader stays switched off. The
  extension resets the chip in software.
* The header pin numbers come from the UNB Dev Board Student Guide, which
  shows the **Rev 5.2** board. On the green **Rev 4.1** board, check the
  labels printed beside the header before wiring.
* **SDA** can go on **P0**, **P1** or **P2** instead of **P8**; choose the same
  pin in the create block. P8 keeps the analog pins free.
* Keep the reader away from metal and from the board's speaker; metal under
  the antenna shortens the range to a few millimetres.

## Blocks

Open the **UNBdev.board RFID** category and place the create block in **on
start**:

* **UNBdev.board RFID reader with SDA on P8/P2/P1/P0** — creates an instance
  and a variable called **rfid**.
* **card present** — `true` while a card is on the reader.
* **card ID** — the ID of the card on the reader, or an empty text when there
  is none.
* **on card detected (cardId)** — runs once each time a card is placed on the
  reader. Drag **cardId** out of the block to use the ID.
* **last card ID** — the ID of the last card read, kept after it is removed.
* **reader connected** and **last error** — check the wiring.

Show each card's ID when it is tapped:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
rfid.onCardDetected(function (cardId) {
    music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

## Example: card lock

Only one card opens the "door". Tap your card once and write down its ID from
the screen, then put it in place of `A1B2C3D4`. No buttons are used, so it
works the same on the green Rev 4.1 and the black Rev 5.2 board.

```typescript
let rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
let allowed = "A1B2C3D4"
rfid.onCardDetected(function (cardId) {
    if (cardId == allowed) {
        basic.showIcon(IconNames.Yes)
        music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
        music.playTone(Note.G5, music.beat(BeatFraction.Quarter))
    } else {
        basic.showIcon(IconNames.No)
        music.playTone(Note.C, music.beat(BeatFraction.Whole))
    }
    basic.pause(1000)
    basic.clearScreen()
})
```

## How it works

* The first block that uses the reader sets up SPI (1 MHz), resets the chip,
  checks its version register, and switches the antenna on.
* A scan sends a wake-up command; any card in range answers. The extension
  then asks for the card's ID, checks its check byte, and formats it as
  hexadecimal.
* **on card detected** scans every 200 ms in the background. The event runs
  once when a card arrives (or a different card is swapped in); the card
  counts as removed after two empty scans.
* If the reader is not found, the next scan tries to set it up again, so the
  reader can be plugged in after the program starts.

## Errors

| Last error | Meaning | Check |
|---|---|---|
| **none** | The scan worked (with or without a card). | |
| **reader not found** | The chip did not answer on SPI. | The four SPI wires, **3.3V**, **GND**, and **RST** on 3.3V; the SDA pin matches the create block. |
| **timeout** | The chip stopped answering part-way through. | A loose wire. |
| **invalid data** | The card's answer was garbled, or two cards were on the reader. | Hold one card flat on the reader. |
| **unsupported card** | The card has a 7-byte ID. | Use the kit's white card or blue fob. |

Check the wiring before anything else:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
```

## Troubleshooting

| Symptom | Check |
|---|---|
| **reader connected** is false | Wiring (see *Errors*); the reader is on **3.3V**, not 5V. |
| Connected, but no card is ever found | Hold the card flat and within about 3 cm, away from metal. |
| The same card fires the event over and over | The card is at the edge of the range; hold it closer and still. |
| **unsupported card** | The card has a 7-byte ID; use a kit card. |

## Provenance

Written for UNB-ECE. The register settings, commands and timing follow the NXP
MFRC522 datasheet and the ISO/IEC 14443-3 card protocol. The wiring follows
the UNB Dev Board Student Guide (Rev 5.2): the micro:bit I/O header carries
the micro:bit's SPI pins, +3V3 and GND, and the 3.3V supply can provide up to
1 A. The extension adds:

* automatic set-up and retry, so the reader can be plugged in late;
* a card ID as text, a card-present check, and a once-per-tap event;
* error codes for a missing reader, a timeout, a garbled answer, and an
  unsupported card.

## Verification status

The block and TypeScript APIs compile against the micro:bit MakeCode target
(v9 and the v8 b.Board editor) with `unbdev-board` v0.3.0, which limits
projects to micro:bit V2. `pxt test` compiles the pure routing, SPI address,
detection, check-byte, hex and UID tests in `test.ts`, and
`scripts/run-asserts.cjs` executes their assertions in Node; CI runs both.
Physical behavior remains **pending** and must be recorded before this module
is described as a supported reader:

* that the I/O header's SPI_EXT pins are the micro:bit's P13, P14 and P15 on
  the board revision used (Rev 4.1 and Rev 5.2);
* **reader connected** with the reader wired and unplugged;
* the IDs of the kit card and fob, read repeatedly, and the reading range;
* **on card detected** firing once per tap, and for a card swapped in;
* the board revision, RC522 module, and micro:bit version used.

Until that record exists, treat the examples as API documentation, not a
hardware validation claim.
