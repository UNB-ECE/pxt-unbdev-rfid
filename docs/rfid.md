# RFID reader (RC522)

The RC522 is a blue reader board for **13.56 MHz RFID cards and key fobs**,
usually sold with a white card and a blue fob. Hold a card on the reader and
the extension reads its **unique ID**, a code like `A1B2C3D4` that is
different for every card. It can also **store a short text** on the card and
read it back. Use it for door locks, attendance, or "tap to start".

* Supported: the cards and fobs that come with RC522 kits (**MIFARE Classic
  1K**, 4-byte ID).
* Card text: up to **48 characters**, kept in the card's data blocks 8, 9 and
  10 and opened with the card's factory key.
* Reported as **card not supported**: cards with a 7-byte ID, such as many NFC
  stickers and phones.

## Connect the reader

The RC522 module has eight pins: **SDA, SCK, MOSI, MISO, IRQ, GND, RST,
3.3V**. Connect it one of two ways, and choose the same one in the create
block. Use female-to-female jumper wires.

### mikroBUS socket (recommended)

Wire the module to **mikroBUS A** (or B). The board's controller runs
the SPI and resets the reader, the same way as the Brilliant Labs MFRC522
Click blocks.

| RC522 pin | mikroBUS socket pin |
|---|---|
| **SDA** (chip select) | **CS** |
| **SCK** | **SCK** |
| **MOSI** | **MOSI** |
| **MISO** | **MISO** |
| **IRQ** | not connected |
| **GND** | **GND** |
| **RST** | **RST** |
| **3.3V** | **3.3V** |

All seven wires go to the same side of the socket (the side with **AN**,
**RST** and **CS**). Check the labels printed beside the socket.

### micro:bit I/O header

The micro:bit's own SPI pins on the board's **micro:bit I/O header (#13)**,
with **SDA** on a screw terminal. This is faster, but uses more wires.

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

* **RST** must be held at 3.3V, or the reader stays switched off. The
  extension resets the chip in software.
* The header pin numbers come from the UNB Dev Board Student Guide, which
  shows the **Rev 5.2** board. On the green **Rev 4.1** board, check the
  labels printed beside the header before wiring.
* **SDA** can go on **P0**, **P1** or **P2** instead of **P8**.

### Both ways

* **3.3V only.** Never connect the RC522 to **+5V**: it is not 5 V tolerant.
* Keep the reader away from metal and from the board's speaker; metal under
  the antenna shortens the range to a few millimetres.

## Blocks

Open the **UNBdev.board RFID** category and place the create block in **on
start**:

* **UNBdev.board RFID reader on mikroBUS A** — creates an instance and a
  variable called **rfid**. Choose **mikroBUS B** or an **I/O header** option to
  match your wiring.
* **is a card on rfid?** — `true` while a card is on the reader.
* **card ID** — the ID of the card on the reader, or an empty text when there
  is none.
* **last card ID** — the ID of the last card read, kept after it is removed.
* **card text** — the text stored on the card on the reader.
* **write … to card on rfid** — waits for a card, then stores up to 48 characters
  on it.
* **on rfid card scanned (cardId)** — runs once each time a card is placed on the
  reader. Drag **cardId** out of the block to use the ID.
* **is rfid connected?** and **last problem** — check the wiring.

Show each card's ID when it is tapped:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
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
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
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

## Example: name badge

Press **A+B**, then tap a card to store a name on it. Tap the card again
later to show the name. A+B is used because buttons A and B are swapped on
the green Rev 4.1 board.

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
input.onButtonPressed(Button.AB, function () {
    basic.showString("TAP")
    rfid.writeText("Alex")
    if (rfid.lastError() == UNBdevRFID.ErrorCode.None) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
rfid.onCardDetected(function (cardId) {
    basic.showString(rfid.readText())
})
```

## How it works

* The first block that uses the reader sets up SPI (on a mikroBUS socket it
  also pulses **RST**), resets the chip, checks its version register, and
  switches the antenna on.
* A scan sends a wake-up command; any card in range answers. The extension
  then asks for the card's ID, checks its check byte, and formats it as
  hexadecimal.
* **card text** and **write … to card on rfid** select the card, log in to its
  sector 2 with the factory key `FF FF FF FF FF FF`, and read or write blocks
  8, 9 and 10 (16 characters each). Every answer from the card is checked
  with its CRC. Block 11, which holds the sector's keys, is never written.
* **on rfid card scanned** scans every 200 ms in the background. The event runs
  once when a card arrives (or a different card is swapped in); the card
  counts as removed after two empty scans.
* If the reader is not found, the next scan tries to set it up again, so the
  reader can be plugged in after the program starts.
* On a mikroBUS socket every register access is a command to the board's
  controller, so it is slower: a scan takes a fraction of a second, reading
  text about a second, and writing text about two seconds.

## Errors

| Last error | Meaning | Check |
|---|---|---|
| **no problem** | The scan worked (with or without a card). | |
| **reader not found** | The chip did not answer on SPI. | The wiring, **3.3V** and **GND**; the create block matches the socket or SDA pin. On the I/O header, **RST** on 3.3V. |
| **no answer** | The chip stopped answering part-way through. | A loose wire. |
| **bad read** | The card's answer was garbled, two cards were on the reader, or the card moved during a text read or write. | Hold one card flat and still on the reader. |
| **card not supported** | The card has a 7-byte ID. | Use the kit's white card or blue fob. |
| **card locked** | The card's key is not the factory key, so its text cannot be read or written. | Use another card. Card IDs still work. |

Check the wiring before anything else:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
```

## Troubleshooting

| Symptom | Check |
|---|---|
| **is rfid connected?** is false | Wiring (see *Errors*); the reader is on **3.3V**, not 5V; the create block names the right socket. |
| Connected, but no card is ever found | Hold the card flat and within about 3 cm, away from metal. |
| The same card fires the event over and over | The card is at the edge of the range; hold it closer and still. |
| **write … to card on rfid** never finishes | It waits for a card: tap one. |
| **card text** is empty | Nothing was written yet, or see **last problem**. |
| **card not supported** | The card has a 7-byte ID; use a kit card. |

## Provenance

Written for UNB-ECE. The register settings, commands and timing follow the NXP
MFRC522 datasheet, the ISO/IEC 14443-3 card protocol and the MIFARE Classic
datasheet. The mikroBUS socket route sends the same controller commands as the
Brilliant Labs MFRC522 Click driver (SPI mode 0, chip select on **CS**, a
reset pulse on **RST**, register writes as one SPI buffer and reads as a
chip-select transfer), and the card text uses the same blocks, key and space
padding, so cards are interchangeable between the two. The I/O header wiring
follows the UNB Dev Board Student Guide (Rev 5.2). The extension adds:

* a choice of mikroBUS socket or micro:bit SPI;
* automatic set-up and retry, so the reader can be plugged in late;
* a card ID as text, a card-present check, and a once-per-tap event;
* CRC checks on every card answer, computed on the micro:bit;
* error codes for a missing reader, a timeout, a garbled answer, an
  unsupported card, and a locked card.

## Verification status

The block and TypeScript APIs compile against the micro:bit MakeCode target
(v9 and the v8 b.Board editor) with `unbdev-board` v0.3.0, which limits
projects to micro:bit V2. `pxt test` compiles the pure routing, SPI frame,
detection, check-byte, hex, UID, CRC, ACK and card-text tests in `test.ts`,
and `scripts/run-asserts.cjs` executes their assertions in Node; CI runs both.
Physical behavior remains **pending** and must be recorded before this module
is described as a supported reader:

* **is rfid connected?** on mikroBUS socket A, mikroBUS socket B and the I/O header, with the
  reader wired and unplugged;
* that the I/O header's SPI_EXT pins are the micro:bit's P13, P14 and P15 on
  the board revision used (Rev 4.1 and Rev 5.2);
* the IDs of the kit card and fob, read repeatedly, and the reading range;
* **on rfid card scanned** firing once per tap, and for a card swapped in;
* text written and read back, including text written by the Brilliant Labs
  blocks, and the time each takes on a mikroBUS socket;
* the board revision, RC522 module, and micro:bit version used.

Until that record exists, treat the examples as API documentation, not a
hardware validation claim.
