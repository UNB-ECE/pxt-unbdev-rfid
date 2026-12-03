# Reader connected

Check whether the RC522 answers on SPI.

```sig
UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA).connected()
```

## Returns

* **true** when the reader answers, **false** when it does not (**last
  error** is then **reader not found**).

## Usage notes

The block resets the reader and reads its version, so use it at the start of a
program to check the wiring, not in a fast loop.

## Example

```blocks
let rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
if (rfid.connected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}
```

## See also

**last error**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
