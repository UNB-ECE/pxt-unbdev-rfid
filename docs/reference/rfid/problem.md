# Problem

A problem value, to compare with **last problem**.

```sig
UNBdevRFID.problem(UNBdevRFID.Problem.None)
```

## Parameters

* **value**: one of **no problem**, **reader not found**, **reader not answering**, **bad reading**, **card not supported**, **card locked**, **card moved**, **two cards at once**.

## Returns

* The chosen problem. Put it in a **=** compare block with **last problem**
  to check whether the reader had that problem.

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

**last problem**

```package
unbdev-rfid=github:UNB-ECE/pxt-unbdev-rfid
```
