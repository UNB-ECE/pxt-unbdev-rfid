# pxt-unbdev-rfid

Independently importable Microsoft MakeCode extension for the RC522 (NXP
MFRC522) RFID reader on UNBdev.board. The reader connects to a **mikroBUS
socket** (A or B, also called Click sockets), where the board's controller runs the SPI, or to the
micro:bit's own SPI pins on the board's micro:bit I/O header (SCK = P13,
MISO = P14, MOSI = P15) with its **SDA** (chip select) pin on a terminal.

This is a sensor extension, separate from the base
[`pxt-unbdev-board`](https://github.com/UNB-ECE/pxt-unbdev-board) extension.
Like the other UNBdev.board sensor extensions it depends on the board
package, so importing it also installs that package and the project is
micro:bit V2 only. The mikroBUS socket route uses that package's controller
transport.

It reads the 4-byte unique ID of the MIFARE Classic 1K cards and fobs sold
with RC522 kits, and stores up to 48 characters of text in their data blocks
8, 9 and 10 with the factory key (compatible with the Brilliant Labs MFRC522
Click blocks). Cards with a 7-byte ID are reported as unsupported.

## Import

Add `https://github.com/UNB-ECE/pxt-unbdev-rfid` in the MakeCode Extensions
dialog. The package declares:

```json
"unbdev-board": "github:unb-ece/pxt-unbdev-board#v0.3.0"
```

## Blocks

After import, the **UNBdev.board RFID** category provides:

* **UNBdev.board RFID reader on mikroBUS A** — create an instance and a variable
  called **rfid**; choose mikroBUS socket B or a micro:bit pins option to match the wiring.
* **is a card on rfid?**, **card ID** (for example `A1B2C3D4`), and **last card
  ID**.
* **card text** and **write … to card on rfid** — read and store up to 48
  characters on the card.
* **on rfid card scanned (cardId)** — run code once each time a card is placed
  on the reader.
* **is rfid connected?** and **last problem** — check the wiring.

A typical program:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
rfid.onCardDetected(function (cardId) {
    music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```

## Hardware

mikroBUS socket (recommended):

| RC522 pin | mikroBUS socket pin |
|---|---|
| **SDA** | **CS** |
| **SCK** / **MOSI** / **MISO** | **SCK** / **MOSI** / **MISO** |
| **RST** | **RST** |
| **3.3V** / **GND** | **3.3V** / **GND** |
| **IRQ** | not connected |

micro:bit I/O header:

| RC522 pin | Connects to |
|---|---|
| **SDA** | **P8** terminal |
| **SCK** / **MISO** / **MOSI** | micro:bit I/O header pins 12 / 11 / 14 (SPI_EXT) |
| **GND** | GND |
| **RST** | **3.3V** terminal |
| **3.3V** | micro:bit I/O header pin 15 (+3V3) |
| **IRQ** | not connected |

The reader is **3.3V only**. Header pin numbers come from the UNB Dev Board
Student Guide (Rev 5.2); check the labels on a Rev 4.1 board. See
[the RFID guide](docs/rfid.md) for details, errors, example card lock and name
badge programs, troubleshooting, and the physical verification list.

## Development

```sh
npm install
npx pxt target microbit
npx pxt install
npx pxt test             # build and compile test.ts
npm run asserts          # run the test.ts assertions in Node
```

## Verification status

The extension and its routing, SPI frame, detection, check-byte, hex, UID,
CRC, ACK and card-text tests compile with `pxt test`. That only type-checks
`test.ts`, so `npm run asserts` (also run in CI) executes its assertions in
Node. Physical behavior remains pending:

* **is rfid connected?** on mikroBUS socket A, mikroBUS socket B and the I/O header;
* that the I/O header's SPI_EXT pins are P13, P14 and P15 on the board
  revision used;
* reading the kit card and fob repeatedly, and the range;
* **on rfid card scanned** firing once per tap;
* card text written and read back, including text written by the Brilliant
  Labs blocks.

Treat the examples as API documentation, not a hardware validation claim.

## License

MIT
