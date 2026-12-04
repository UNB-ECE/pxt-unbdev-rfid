// Compile-time and pure tests for the RFID extension. Talking to the reader
// requires the physical module, so only the connection routing, SPI address
// and FIFO frames, reader detection, UID check byte, hex formatting, UID
// validation, CRC_A, card ACK, and card text encoding are covered here. `pxt test` compiles this file but does not execute it;
// `node scripts/run-asserts.cjs` runs the assertions (CI does both).

control.assert(UNBdevRFID.pinFor(UNBdevRFID.Connection.P8) == DigitalPin.P8, "RFID P8 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.Connection.P0) == DigitalPin.P0, "RFID P0 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.Connection.P1) == DigitalPin.P1, "RFID P1 route")
control.assert(UNBdevRFID.pinFor(UNBdevRFID.Connection.P2) == DigitalPin.P2, "RFID P2 route")
control.assert(UNBdevRFID.isClick(UNBdevRFID.Connection.ClickA), "RFID Click A is a socket")
control.assert(UNBdevRFID.isClick(UNBdevRFID.Connection.ClickB), "RFID Click B is a socket")
control.assert(!UNBdevRFID.isClick(UNBdevRFID.Connection.P8), "RFID P8 is the I/O header")
control.assert(!UNBdevRFID.isClick(UNBdevRFID.Connection.P0), "RFID P0 is the I/O header")

// SPI address bytes (datasheet 8.1.2.3): read = 1 aaaaaa 0, write = 0 aaaaaa 0.
control.assert(UNBdevRFID.readAddress(UNBdevRFID.VERSION_REG) == 0xee, "RFID read VersionReg")
control.assert(UNBdevRFID.writeAddress(UNBdevRFID.COMMAND_REG) == 0x02, "RFID write CommandReg")
control.assert(UNBdevRFID.readAddress(UNBdevRFID.FIFO_DATA_REG) == 0x92, "RFID read FIFODataReg")
control.assert(UNBdevRFID.writeAddress(UNBdevRFID.T_RELOAD_REG_L) == 0x5a, "RFID write TReloadRegL")
control.assert(UNBdevRFID.writeAddress(0x3f) == 0x7e, "RFID highest register write")
control.assert(UNBdevRFID.readAddress(0x3f) == 0xfe, "RFID highest register read")
// Only 6 address bits exist: a larger number is masked, never sets bit 7.
control.assert(UNBdevRFID.writeAddress(0x80) == 0x00, "RFID write address masked")
control.assert(UNBdevRFID.readAddress(0x80) == 0x80, "RFID read address masked")

// FIFO bursts: one address byte then the data; reads repeat the address.
control.assert(UNBdevRFID.fifoWriteFrame([0x93, 0x20]).join() == [0x12, 0x93, 0x20].join(), "RFID FIFO write frame")
control.assert(UNBdevRFID.fifoReadFrame(3).join() == [0x92, 0x92, 0x92, 0x00].join(), "RFID FIFO read frame")
control.assert(UNBdevRFID.fifoReadFrame(1).join() == [0x92, 0x00].join(), "RFID FIFO read one byte")

// Reader detection: no chip on SPI reads 0x00 or 0xFF.
control.assert(UNBdevRFID.readerPresent(0x92), "RFID version 2.0 present")
control.assert(UNBdevRFID.readerPresent(0x91), "RFID version 1.0 present")
control.assert(UNBdevRFID.readerPresent(0xb2), "RFID clone present")
control.assert(!UNBdevRFID.readerPresent(0x00), "RFID 0x00 not present")
control.assert(!UNBdevRFID.readerPresent(0xff), "RFID 0xFF not present")

// UID check byte: XOR of the four UID bytes.
control.assert(UNBdevRFID.bccOk([0x12, 0x34, 0x56, 0x78, 0x08]), "RFID BCC ok")
control.assert(!UNBdevRFID.bccOk([0x12, 0x34, 0x56, 0x78, 0x09]), "RFID BCC wrong")
control.assert(!UNBdevRFID.bccOk([0x12, 0x34]), "RFID BCC needs five bytes")

// Hex formatting keeps leading zeros.
control.assert(UNBdevRFID.toHex([0x0a, 0xff, 0x00, 0x7b]) == "0AFF007B", "RFID hex")
control.assert(UNBdevRFID.toHex([]) == "", "RFID hex empty")

// UID validation.
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56, 0x78, 0x08]) == UNBdevRFID.ErrorCode.None,
    "RFID valid 4-byte UID")
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56, 0x78, 0x00]) == UNBdevRFID.ErrorCode.InvalidData,
    "RFID bad check byte")
control.assert(UNBdevRFID.errorForUid([0x88, 0x04, 0x11, 0x22, 0x88 ^ 0x04 ^ 0x11 ^ 0x22]) == UNBdevRFID.ErrorCode.UnsupportedCard,
    "RFID 7-byte UID unsupported")
control.assert(UNBdevRFID.errorForUid([0x12, 0x34, 0x56]) == UNBdevRFID.ErrorCode.InvalidData,
    "RFID short answer invalid")

// CRC_A (ISO/IEC 14443-3) against published frames: HLTA 50 00 57 CD and
// READ block 0 30 00 02 A8.
control.assert(UNBdevRFID.crcA([0x50, 0x00]).join() == [0x57, 0xcd].join(), "RFID CRC_A HLTA")
control.assert(UNBdevRFID.crcA([0x30, 0x00]).join() == [0x02, 0xa8].join(), "RFID CRC_A READ 0")
control.assert(UNBdevRFID.crcA([]).join() == [0x63, 0x63].join(), "RFID CRC_A preset")
control.assert(UNBdevRFID.withCrc([0x30, 0x08]).length == 4, "RFID frame with CRC")
control.assert(UNBdevRFID.crcOk([0x50, 0x00, 0x57, 0xcd]), "RFID CRC ok")
control.assert(!UNBdevRFID.crcOk([0x50, 0x00, 0xcd, 0x57]), "RFID CRC byte order")
control.assert(!UNBdevRFID.crcOk([0x57, 0xcd]), "RFID CRC needs data")
control.assert(!UNBdevRFID.crcOk([0x63, 0x63]), "RFID CRC of nothing is not an answer")
control.assert(UNBdevRFID.crcOk(UNBdevRFID.withCrc([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])),
    "RFID CRC of a full block")

// MIFARE ACK is the 4-bit value 0xA.
control.assert(UNBdevRFID.ackOk([0x0a]), "RFID ACK")
control.assert(UNBdevRFID.ackOk([0xfa]), "RFID ACK uses only the 4 received bits")
control.assert(!UNBdevRFID.ackOk([0x04]), "RFID NAK")
control.assert(!UNBdevRFID.ackOk([]), "RFID no ACK")
control.assert(!UNBdevRFID.ackOk(null), "RFID null ACK")

// Card text: 48 bytes in blocks 8-10, padded with spaces; never block 11.
control.assert(UNBdevRFID.TEXT_BLOCKS.join() == "8,9,10", "RFID text blocks avoid the sector trailer")
control.assert(UNBdevRFID.textToBytes("Hi").length == 48, "RFID text is 48 bytes")
control.assert(UNBdevRFID.textToBytes("Hi")[0] == 72 && UNBdevRFID.textToBytes("Hi")[1] == 105, "RFID text bytes")
control.assert(UNBdevRFID.textToBytes("Hi")[47] == 32, "RFID text padded with spaces")
control.assert(UNBdevRFID.textToBytes("").every(b => b == 32), "RFID empty text all spaces")
let longText = ""
for (let i = 0; i < 60; i++) longText += "x"
control.assert(UNBdevRFID.textToBytes(longText).length == 48, "RFID long text cut at 48")
control.assert(UNBdevRFID.bytesToText(UNBdevRFID.textToBytes("hello world")) == "hello world", "RFID text round trip")
control.assert(UNBdevRFID.bytesToText([65, 32, 66, 0, 0, 32]) == "A B", "RFID text trims padding only at the end")
control.assert(UNBdevRFID.bytesToText([32, 32]) == "", "RFID blank card text")

// ErrorReg after a command: collision means two cards; other errors are a
// bad read, or a refused login while authenticating.
control.assert(UNBdevRFID.errorForErrorReg(0x00, false) == UNBdevRFID.ErrorCode.None, "RFID no ErrorReg bits")
control.assert(UNBdevRFID.errorForErrorReg(0x04, false) == UNBdevRFID.ErrorCode.None, "RFID CRC bit is checked in software")
control.assert(UNBdevRFID.errorForErrorReg(0x08, false) == UNBdevRFID.ErrorCode.TwoCards, "RFID collision is two cards")
control.assert(UNBdevRFID.errorForErrorReg(0x02, false) == UNBdevRFID.ErrorCode.InvalidData, "RFID parity is a bad read")
control.assert(UNBdevRFID.errorForErrorReg(0x0a, false) == UNBdevRFID.ErrorCode.TwoCards, "RFID collision wins")
control.assert(UNBdevRFID.errorForErrorReg(0x08, true) == UNBdevRFID.ErrorCode.CardLocked, "RFID refused login")

// Rescan before a retry: gone or swapped means the card moved.
control.assert(UNBdevRFID.errorAfterRescan("", "7A5FB2A5", UNBdevRFID.ErrorCode.None) == UNBdevRFID.ErrorCode.CardMoved,
    "RFID card gone is card moved")
control.assert(UNBdevRFID.errorAfterRescan("2445D23E", "7A5FB2A5", UNBdevRFID.ErrorCode.None) == UNBdevRFID.ErrorCode.CardMoved,
    "RFID other card is card moved")
control.assert(UNBdevRFID.errorAfterRescan("7A5FB2A5", "7A5FB2A5", UNBdevRFID.ErrorCode.None) == UNBdevRFID.ErrorCode.None,
    "RFID same card can retry")
control.assert(UNBdevRFID.errorAfterRescan("", "7A5FB2A5", UNBdevRFID.ErrorCode.TwoCards) == UNBdevRFID.ErrorCode.TwoCards,
    "RFID rescan problem is kept")

// Retry only when trying again can help.
control.assert(UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.InvalidData), "RFID retry bad read")
control.assert(UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.CardLocked), "RFID retry refused login")
control.assert(UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.Timeout), "RFID retry reader timeout")
control.assert(!UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.UnsupportedCard), "RFID no retry unsupported card")
control.assert(!UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.NotPresent), "RFID no retry missing reader")
control.assert(!UNBdevRFID.worthRetrying(UNBdevRFID.ErrorCode.None), "RFID no retry without a problem")
control.assert(UNBdevRFID.CARD_ATTEMPTS == 3, "RFID three tries")

// Compile the public API without performing hardware I/O.
if (false) {
    const rfid = UNBdevRFID.createReader(UNBdevRFID.Connection.ClickA)
    const header = UNBdevRFID.createReader(UNBdevRFID.Connection.P8)
    header.writeText("hello")
    if (header.readText() == "hello") basic.showIcon(IconNames.Yes)
    rfid.onCardDetected(function (cardId) {
        basic.showString(cardId)
    })
    if (rfid.connected() && rfid.cardPresent()) basic.showString(rfid.cardId())
    if (rfid.lastError() != UNBdevRFID.ErrorCode.None) basic.showString(rfid.lastCardId())
}
