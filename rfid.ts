/**
 * MFRC522 (RC522) RFID reader on UNBdev.board.
 *
 * The RC522 module talks SPI. It is wired to the micro:bit's own SPI pins on
 * the board's micro:bit I/O header (SCK = P13, MISO = P14, MOSI = P15) with
 * its chip select (the module's SDA pin) on a pin terminal, P8 by default.
 * The module runs on 3.3V only.
 *
 * The extension reads the unique ID (UID) of the 13.56 MHz cards and key fobs
 * sold with RC522 kits (MIFARE Classic, 4-byte UID). Cards with 7-byte UIDs
 * are reported as unsupported. Reading or writing the card's memory is not
 * included.
 *
 * Register names, commands and the start-up settings follow the NXP MFRC522
 * datasheet. Physical behavior remains pending verification; see
 * docs/rfid.md.
 */
//% color=#3949AB icon="" block="UNBdev.board RFID"
//% weight=320
//% groups='["Read", "Events", "Diagnostics"]'
namespace UNBdevRFID {
    /** Pin terminal for the module's SDA (chip select) pin. */
    export enum ChipSelect {
        //% block="P8"
        P8 = 8,
        //% block="P2"
        P2 = 2,
        //% block="P1"
        P1 = 1,
        //% block="P0"
        P0 = 0
    }

    /** Problem with the newest scan. */
    export enum ErrorCode {
        //% block="none"
        None = 0,
        //% block="reader not found"
        NotPresent = 1,
        //% block="timeout"
        Timeout = 2,
        //% block="invalid data"
        InvalidData = 3,
        //% block="unsupported card"
        UnsupportedCard = 4
    }

    // MFRC522 registers (datasheet section 9).
    export const COMMAND_REG = 0x01
    export const COM_IRQ_REG = 0x04
    export const ERROR_REG = 0x06
    export const FIFO_DATA_REG = 0x09
    export const FIFO_LEVEL_REG = 0x0a
    export const BIT_FRAMING_REG = 0x0d
    export const COLL_REG = 0x0e
    export const MODE_REG = 0x11
    export const TX_CONTROL_REG = 0x14
    export const TX_ASK_REG = 0x15
    export const T_MODE_REG = 0x2a
    export const T_PRESCALER_REG = 0x2b
    export const T_RELOAD_REG_H = 0x2c
    export const T_RELOAD_REG_L = 0x2d
    export const VERSION_REG = 0x37

    // MFRC522 commands and card (PICC) commands.
    const CMD_IDLE = 0x00
    const CMD_TRANSCEIVE = 0x0c
    const CMD_SOFT_RESET = 0x0f
    const PICC_WUPA = 0x52
    const PICC_ANTICOLL_CL1 = 0x93
    const CASCADE_TAG = 0x88

    const SPI_FREQUENCY = 1000000
    const TRANSCEIVE_TIMEOUT_MS = 50
    const POLL_INTERVAL_MS = 200
    /** Empty scans in a row before a card counts as removed. */
    export const MISSES_TO_REMOVE = 2

    /** Map a terminal to the micro:bit digital pin. */
    //% blockHidden=true
    export function pinFor(cs: ChipSelect): DigitalPin {
        if (cs == ChipSelect.P0) return DigitalPin.P0
        if (cs == ChipSelect.P1) return DigitalPin.P1
        if (cs == ChipSelect.P2) return DigitalPin.P2
        return DigitalPin.P8
    }

    /** SPI address byte to read a register: 1 aaaaaa 0. */
    //% blockHidden=true
    export function readAddress(register: number): number {
        return ((register << 1) & 0x7e) | 0x80
    }

    /** SPI address byte to write a register: 0 aaaaaa 0. */
    //% blockHidden=true
    export function writeAddress(register: number): number {
        return (register << 1) & 0x7e
    }

    /** VersionReg reads 0x00 or 0xFF when no chip answers on SPI. */
    //% blockHidden=true
    export function readerPresent(version: number): boolean {
        return version != 0x00 && version != 0xff
    }

    /** True when byte 4 is the XOR of bytes 0 to 3 (the UID check byte). */
    //% blockHidden=true
    export function bccOk(bytes: number[]): boolean {
        if (bytes.length != 5) return false
        return (bytes[0] ^ bytes[1] ^ bytes[2] ^ bytes[3]) == bytes[4]
    }

    /** Format bytes as upper-case hexadecimal, two digits each. */
    //% blockHidden=true
    export function toHex(bytes: number[]): string {
        const digits = "0123456789ABCDEF"
        let text = ""
        for (const b of bytes) {
            text += digits.charAt((b >> 4) & 0x0f) + digits.charAt(b & 0x0f)
        }
        return text
    }

    /**
     * Check an anticollision answer (4 UID bytes + check byte) and return
     * the error it means, or None.
     */
    //% blockHidden=true
    export function errorForUid(answer: number[]): ErrorCode {
        if (answer.length != 5) return ErrorCode.InvalidData
        if (!bccOk(answer)) return ErrorCode.InvalidData
        if (answer[0] == CASCADE_TAG) return ErrorCode.UnsupportedCard
        return ErrorCode.None
    }

    /**
     * One RC522 reader.
     *
     * Create it with `createReader`. The reader is set up on first use, and
     * set up again later if it was not found, so it can be plugged in after
     * the program starts.
     */
    export class Reader {
        private cs: DigitalPin
        private ready = false
        private error = ErrorCode.None
        private lastId = ""
        private present = false
        private misses = 0
        private polling = false
        private busy = false
        private handler: (cardId: string) => void = null

        constructor(cs: ChipSelect) {
            this.cs = pinFor(cs)
        }

        /** Check whether a card is on the reader. */
        //% blockId=unbdev_rfid_card_present
        //% block="$this card present"
        //% this.shadow=variables_get this.defl=rfid
        //% group="Read"
        //% weight=90
        //% help=github:unbdev-rfid/docs/reference/rfid/card-present
        cardPresent(): boolean {
            return this.scan() != ""
        }

        /** Read the ID of the card on the reader, or "" when there is none. */
        //% blockId=unbdev_rfid_card_id
        //% block="$this card ID"
        //% this.shadow=variables_get this.defl=rfid
        //% group="Read"
        //% weight=85
        //% help=github:unbdev-rfid/docs/reference/rfid/card-id
        cardId(): string {
            return this.scan()
        }

        /** Run code once each time a card is placed on the reader. */
        // afterOnStart: MakeCode otherwise emits event blocks before "on
        // start", so the handler would be registered on a variable that is
        // still null.
        //% blockId=unbdev_rfid_on_card
        //% block="on $this card detected"
        //% this.shadow=variables_get this.defl=rfid
        //% draggableParameters="reporter"
        //% afterOnStart=true
        //% group="Events"
        //% weight=70
        //% help=github:unbdev-rfid/docs/reference/rfid/on-card
        onCardDetected(handler: (cardId: string) => void): void {
            this.handler = handler
            this.startPolling()
        }

        /** The ID of the last card read, kept after the card is removed. */
        //% blockId=unbdev_rfid_last_card_id
        //% block="$this last card ID"
        //% this.shadow=variables_get this.defl=rfid
        //% group="Read"
        //% weight=80
        //% help=github:unbdev-rfid/docs/reference/rfid/last-card-id
        lastCardId(): string {
            return this.lastId
        }

        /** Check whether the reader answers on SPI. */
        //% blockId=unbdev_rfid_connected
        //% block="$this reader connected"
        //% this.shadow=variables_get this.defl=rfid
        //% group="Diagnostics"
        //% weight=40
        //% help=github:unbdev-rfid/docs/reference/rfid/connected
        connected(): boolean {
            this.lock()
            this.ready = false
            const ok = this.begin()
            this.unlock()
            return ok
        }

        /** The problem with the newest scan, or none. */
        //% blockId=unbdev_rfid_last_error
        //% block="$this last error"
        //% this.shadow=variables_get this.defl=rfid
        //% group="Diagnostics"
        //% weight=35
        //% help=github:unbdev-rfid/docs/reference/rfid/last-error
        lastError(): ErrorCode {
            return this.error
        }

        // Look for a card. Returns its ID, or "" when there is none or the
        // scan failed (see lastError). A card that has just been read is
        // left in the READY state, which ignores the first wake-up command;
        // the second one finds it again.
        private scan(): string {
            this.lock()
            let id = ""
            if (this.begin()) {
                this.error = ErrorCode.None
                let answered = this.wakeUp()
                if (!answered && this.error == ErrorCode.None) answered = this.wakeUp()
                if (answered) {
                    const answer = this.transceive([PICC_ANTICOLL_CL1, 0x20], 0x00)
                    if (answer) {
                        this.error = errorForUid(answer)
                        if (this.error == ErrorCode.None) id = toHex(answer.slice(0, 4))
                    }
                }
            }
            if (id != "") this.lastId = id
            this.unlock()
            return id
        }

        private wakeUp(): boolean {
            // Clear ValuesAfterColl so bits received after a collision are kept.
            this.writeRegister(COLL_REG, this.readRegister(COLL_REG) & 0x7f)
            const answer = this.transceive([PICC_WUPA], 0x07)
            return answer != null && answer.length == 2
        }

        // Set up SPI and the chip. Returns false (error NotPresent) when the
        // chip does not answer.
        private begin(): boolean {
            if (this.ready) return true
            pins.spiPins(DigitalPin.P15, DigitalPin.P14, DigitalPin.P13)
            pins.spiFormat(8, 0)
            pins.spiFrequency(SPI_FREQUENCY)
            pins.digitalWritePin(this.cs, 1)

            this.writeRegister(COMMAND_REG, CMD_SOFT_RESET)
            basic.pause(50)
            // Wait for the PowerDown bit to clear after the reset.
            for (let i = 0; i < 10 && (this.readRegister(COMMAND_REG) & 0x10) != 0; i++) basic.pause(10)

            if (!readerPresent(this.readRegister(VERSION_REG))) {
                this.error = ErrorCode.NotPresent
                return false
            }
            // Timer: 13.56 MHz / (2 * 169 + 1) = 40 kHz; 1000 ticks = 25 ms
            // receive timeout, started automatically after each transmission.
            this.writeRegister(T_MODE_REG, 0x80)
            this.writeRegister(T_PRESCALER_REG, 0xa9)
            this.writeRegister(T_RELOAD_REG_H, 0x03)
            this.writeRegister(T_RELOAD_REG_L, 0xe8)
            this.writeRegister(TX_ASK_REG, 0x40)   // 100 % ASK modulation
            this.writeRegister(MODE_REG, 0x3d)     // CRC preset 0x6363
            const tx = this.readRegister(TX_CONTROL_REG)
            if ((tx & 0x03) != 0x03) this.writeRegister(TX_CONTROL_REG, tx | 0x03)  // antenna on
            this.ready = true
            this.error = ErrorCode.None
            return true
        }

        // Send bytes to the card and return its answer. Returns null when no
        // card answered (error stays None) or on a fault (error set).
        private transceive(data: number[], bitFraming: number): number[] {
            this.writeRegister(COMMAND_REG, CMD_IDLE)
            this.writeRegister(COM_IRQ_REG, 0x7f)       // clear interrupt flags
            this.writeRegister(FIFO_LEVEL_REG, 0x80)    // flush the FIFO
            for (const b of data) this.writeRegister(FIFO_DATA_REG, b)
            this.writeRegister(BIT_FRAMING_REG, bitFraming)
            this.writeRegister(COMMAND_REG, CMD_TRANSCEIVE)
            this.writeRegister(BIT_FRAMING_REG, bitFraming | 0x80)  // StartSend

            const start = input.runningTime()
            while (true) {
                const irq = this.readRegister(COM_IRQ_REG)
                if (irq & 0x30) break                   // RxIRq or IdleIRq: answer received
                if (irq & 0x01) return null             // TimerIRq: no card answered
                if (input.runningTime() - start > TRANSCEIVE_TIMEOUT_MS) {
                    this.error = ErrorCode.Timeout
                    this.ready = false
                    return null
                }
            }
            this.writeRegister(BIT_FRAMING_REG, bitFraming)

            if (this.readRegister(ERROR_REG) & 0x1b) {  // overflow, collision, parity, protocol
                this.error = ErrorCode.InvalidData
                return null
            }
            const count = this.readRegister(FIFO_LEVEL_REG)
            const answer: number[] = []
            for (let i = 0; i < count; i++) answer.push(this.readRegister(FIFO_DATA_REG))
            return answer
        }

        private writeRegister(register: number, value: number): void {
            pins.digitalWritePin(this.cs, 0)
            pins.spiWrite(writeAddress(register))
            pins.spiWrite(value)
            pins.digitalWritePin(this.cs, 1)
        }

        private readRegister(register: number): number {
            pins.digitalWritePin(this.cs, 0)
            pins.spiWrite(readAddress(register))
            const value = pins.spiWrite(0)
            pins.digitalWritePin(this.cs, 1)
            return value
        }

        // Only one fiber may use the reader at a time: begin() pauses, so a
        // second fiber could otherwise interleave its SPI transfers.
        private lock(): void {
            while (this.busy) basic.pause(5)
            this.busy = true
        }

        private unlock(): void {
            this.busy = false
        }

        private startPolling(): void {
            if (this.polling) return
            this.polling = true
            const reader = this
            control.inBackground(function () {
                let currentId = ""
                while (true) {
                    const id = reader.scan()
                    if (id != "") {
                        reader.misses = 0
                        // A new card, or a different card swapped in without a gap.
                        if (!reader.present || id != currentId) {
                            reader.present = true
                            currentId = id
                            if (reader.handler) {
                                const h = reader.handler
                                control.inBackground(function () { h(id) })
                            }
                        }
                    } else if (reader.present) {
                        reader.misses++
                        if (reader.misses >= MISSES_TO_REMOVE) {
                            reader.present = false
                            currentId = ""
                        }
                    }
                    basic.pause(POLL_INTERVAL_MS)
                }
            })
        }
    }

    /** Create an RC522 RFID reader. */
    //% blockId=unbdev_rfid_create
    //% block="UNBdev.board RFID reader with SDA on $cs"
    //% cs.defl=UNBdevRFID.ChipSelect.P8
    //% blockSetVariable="rfid"
    //% group="Read"
    //% weight=100
    //% help=github:unbdev-rfid/docs/reference/rfid/create
    export function createReader(cs: ChipSelect): Reader {
        return new Reader(cs)
    }
}
