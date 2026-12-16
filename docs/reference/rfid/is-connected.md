# Is the reader connected?

Check whether the RC522 answers on SPI.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA).isConnected()
```

## Returns

* **true** when the reader answers, **false** when it does not (**last problem** is then **reader not found**).

## Usage notes

The block resets the reader and reads its version, so use it at the start of a
program to check the wiring, not in a fast loop.

## Example

```blocks
let rfidReader = UNBdevRFID.createReader(UNBdevRFID.Connection.MikroBusA)
if (rfidReader.isConnected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
```

## See also

**last problem**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
