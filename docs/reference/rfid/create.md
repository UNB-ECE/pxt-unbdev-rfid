# Create an RFID reader

Create an RC522 RFID reader.

```sig
UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
```

The block makes a variable called **rfid** that holds the reader. All the
other RFID blocks use that variable. Put it in **on start**.

## Parameters

* **cs**: the pin terminal the module's **SDA** pin is connected to: **P8**
  (the default), **P2**, **P1**, or **P0**.

## Returns

* An RFID reader. It is set up the first time another RFID block uses it.

## Wiring

| RC522 pin | Connects to |
|---|---|
| **SDA** | **P8** terminal |
| **SCK** | I/O header pin 12 (SPI_EXT_SCK) |
| **MISO** | I/O header pin 11 (SPI_EXT_MISO) |
| **MOSI** | I/O header pin 14 (SPI_EXT_MOSI) |
| **GND** | GND |
| **RST** | **3.3V** terminal |
| **3.3V** | I/O header pin 15 (+3V3) |

* **3.3V only**; never connect the reader to +5V. IRQ is not connected.
* Header pin numbers are for the Rev 5.2 board; on Rev 4.1 check the labels.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.ChipSelect.P8)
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

**card ID**, **on card detected**, **reader connected**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
