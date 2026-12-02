# pxt-unbdev-rfid

Independently importable Microsoft MakeCode extension for the RC522 (NXP
MFRC522) RFID reader on UNBdev.board. The reader uses the micro:bit's own SPI
pins on the board's micro:bit I/O header (SCK = P13, MISO = P14, MOSI = P15),
with its **SDA** (chip select) pin on the **P8** terminal by default.

This is a sensor extension, separate from the base
[`pxt-unbdev-board`](https://github.com/UNB-ECE/pxt-unbdev-board) extension.
Like the other UNBdev.board sensor extensions it depends on the board
package, so importing it also installs that package and the project is
micro:bit V2 only. The reader is driven directly over the micro:bit's SPI,
not through the routed controller transport or the mikroBUS sockets.

It reads the 4-byte unique ID of the MIFARE Classic cards and fobs sold with
RC522 kits. Cards with a 7-byte ID are reported as unsupported; reading or
writing card memory is not included.

## Import

Add `https://github.com/UNB-ECE/pxt-unbdev-rfid` in the MakeCode Extensions
dialog. The package declares:

```json
"unbdev-board": "github:unb-ece/pxt-unbdev-board#v0.3.0"
```

## Blocks

After import, the **UNBdev.board RFID** category provides:

* **UNBdev.board RFID reader with SDA on P8/P2/P1/P0** — create an instance
  and a variable called **rfid**.
* **card present**, **card ID** (for example `A1B2C3D4`), and **last card
  ID**.
* **on card detected (cardId)** — run code once each time a card is placed
  on the reader.
* **reader connected** and **last error** — check the wiring.

A typical program:

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
rfid.onCardDetected(function (cardId) {
    music.playTone(Note.C5, music.beat(BeatFraction.Eighth))
    basic.showString(cardId)
})
```

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```

## Hardware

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
[the RFID guide](docs/rfid.md) for details, errors, an example card lock,
troubleshooting, and the physical verification list.

## Development

```sh
npm install
npx pxt target microbit
npx pxt install
npx pxt test             # build and compile test.ts
npm run asserts          # run the test.ts assertions in Node
```

## Verification status

The extension and its routing, SPI address, detection, check-byte, hex and UID
tests compile with `pxt test`. That only type-checks `test.ts`, so
`npm run asserts` (also run in CI) executes its assertions in Node. Physical
behavior remains pending:

* that the I/O header's SPI_EXT pins are P13, P14 and P15 on the board
  revision used;
* **reader connected** with the reader wired and unplugged;
* reading the kit card and fob repeatedly, and the range;
* **on card detected** firing once per tap.

Treat the examples as API documentation, not a hardware validation claim.

## License

MIT
