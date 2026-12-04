# Create an RFID reader

Create an RC522 RFID reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
```

The block makes a variable called **rfid** that holds the reader. All the
other RFID blocks use that variable. Put it in **on start**.

## Parameters

* **connection**: where the reader is wired: **mikroBUS A** (the
  default) or **mikroBUS B**, or **micro:bit pins (SDA on P8)** (or P2,
  P1, P0) for the micro:bit's own SPI pins on the I/O header.

## Returns

* An RFID reader. It is set up the first time another RFID block uses it.

## Wiring: mikroBUS socket

| RC522 pin | mikroBUS socket pin |
|---|---|
| **SDA** | **CS** |
| **SCK** | **SCK** |
| **MOSI** | **MOSI** |
| **MISO** | **MISO** |
| **IRQ** | not connected |
| **GND** | **GND** |
| **RST** | **RST** |
| **3.3V** | **3.3V** |

All seven wires go to the same side of the socket.

## Wiring: I/O header

| RC522 pin | Connects to |
|---|---|
| **SDA** | **P8** terminal |
| **SCK** | I/O header pin 12 (SPI_EXT_SCK) |
| **MISO** | I/O header pin 11 (SPI_EXT_MISO) |
| **MOSI** | I/O header pin 14 (SPI_EXT_MOSI) |
| **GND** | GND |
| **RST** | **3.3V** terminal |
| **3.3V** | I/O header pin 15 (+3V3) |

* **3.3V only**; never connect the reader to +5V.
* Header pin numbers are for the Rev 5.2 board; on Rev 4.1 check the labels.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
basic.forever(function () {
    if (rfid.cardPresent()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.clearScreen()
    }
    basic.pause(200)
})
```

## See also

**card ID**, **on rfid card scanned**, **card text**, **is rfid connected?**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
