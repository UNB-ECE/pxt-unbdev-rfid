/**
 * MFRC522 (RC522) RFID reader on UNBdev.board.
 *
 * The RC522 module talks SPI. It can be connected two ways:
 *
 * * **Click socket A or B** (default): the module's pins go to the mikroBUS
 *   socket and the board's controller runs the SPI, the same route as the
 *   Brilliant Labs MFRC522 Click driver. The controller also drives RST.
 * * **micro:bit I/O header**: the micro:bit's own SPI pins (SCK = P13,
 *   MISO = P14, MOSI = P15) with chip select (the module's SDA pin) on a pin
 *   terminal, P8 by default. RST is tied to 3.3V.
 *
 * The module runs on 3.3V only.
 *
 * The extension reads the unique ID (UID) of the 13.56 MHz cards and key fobs
 * sold with RC522 kits (MIFARE Classic 1K, 4-byte UID), and stores up to 48
 * characters of text in data blocks 8, 9 and 10 (sector 2) with the factory
 * key. Cards with 7-byte UIDs are reported as unsupported. The sector
 * trailers, which hold the keys, are never written.
 *
 * Register names, commands and the start-up settings follow the NXP MFRC522
 * datasheet; the card commands follow ISO/IEC 14443-3 and the MIFARE Classic
 * datasheet. Physical behavior remains pending verification; see
 * docs/rfid.md.
 */
//% color=#3949AB icon="" block="UNBdev.board RFID"
//% weight=320
//% groups='["Read", "Card text", "Events", "Check"]'
namespace UNBdevRFID {
    /** Where the reader is connected. */
    export enum Connection {
        //% block="mikroBUS A"
        MikroBusA = 101,
        //% block="mikroBUS B"
        MikroBusB = 102,
        //% block="micro:bit pins (SDA on P8)"
        P8 = 8,
        //% block="micro:bit pins (SDA on P2)"
        P2 = 2,
        //% block="micro:bit pins (SDA on P1)"
        P1 = 1,
        //% block="micro:bit pins (SDA on P0)"
        P0 = 0
    }

    /** Problem with the newest scan. */
    export enum Problem {
        //% block="no problem"
        //% blockIdentity=UNBdevRFID.problem
        None = 0,
        //% block="reader not found"
        //% blockIdentity=UNBdevRFID.problem
        NotFound = 1,
        //% block="reader not answering"
        //% blockIdentity=UNBdevRFID.problem
        NotAnswering = 2,
        //% block="bad reading"
        //% blockIdentity=UNBdevRFID.problem
        BadReading = 3,
        //% block="card not supported"
        //% blockIdentity=UNBdevRFID.problem
        UnsupportedCard = 4,
        //% block="card locked"
        //% blockIdentity=UNBdevRFID.problem
        CardLocked = 5,
        //% block="card moved"
        //% blockIdentity=UNBdevRFID.problem
        CardMoved = 6,
        //% block="two cards at once"
        //% blockIdentity=UNBdevRFID.problem
        TwoCards = 7
    }

    /**
     * A problem, to compare with last problem.
     * @param value the problem, eg: UNBdevRFID.Problem.None
     */
    //% blockId=unbdev_rfid_problem
    //% block="$value"
    //% shim=TD_ID
    //% group="Check"
    //% weight=34
    //% help=github:unbdev-rfid/docs/reference/rfid/problem
    export function problem(value: Problem): Problem {
        return value
    }

    // MFRC522 registers (datasheet section 9).
    export const COMMAND_REG = 0x01
    export const COM_IRQ_REG = 0x04
    export const ERROR_REG = 0x06
    export const STATUS2_REG = 0x08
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

    // MFRC522 commands.
    const CMD_IDLE = 0x00
    const CMD_TRANSCEIVE = 0x0c
    const CMD_MF_AUTHENT = 0x0e
    const CMD_SOFT_RESET = 0x0f

    // Card (PICC) commands.
    const PICC_WUPA = 0x52
    const PICC_SEL_CL1 = 0x93
    const PICC_AUTH_KEY_A = 0x60
    const PICC_READ = 0x30
    const PICC_WRITE = 0xa0
    const CASCADE_TAG = 0x88

    /** Data blocks that hold the card text: sector 2, never its trailer (11). */
    export const TEXT_BLOCKS = [8, 9, 10]
    /** Bytes in one MIFARE Classic block. */
    export const BLOCK_SIZE = 16
    /** Most characters of text a card holds. */
    export const MAX_TEXT_LENGTH = 48
    /** Factory key A of a new MIFARE Classic card. */
    const DEFAULT_KEY = [0xff, 0xff, 0xff, 0xff, 0xff, 0xff]

    // Controller SPI function that writes a buffer with chip select held low
    // and returns the bytes clocked in (BLiX SPI_READBULK_CS).
    const SPI_READ_BULK_CS = 6

    const SPI_FREQUENCY = 1000000
    const TRANSCEIVE_TIMEOUT_MS = 100
    const POLL_INTERVAL_MS = 200
    /** Empty scans in a row before a card counts as removed. */
    export const MISSES_TO_REMOVE = 2
    /** Tries for a card text read or write before giving up. */
    export const CARD_ATTEMPTS = 3
    const RETRY_PAUSE_MS = 50

    /**
     * The problem an ErrorReg value means after a command. Collision (bit 3)
     * means two cards answered at once; overflow, parity or protocol errors
     * mean a bad read, or a refused login during authentication.
     */
    //% blockHidden=true
    export function problemForErrorReg(value: number, authenticating: boolean): Problem {
        if ((value & 0x1b) == 0) return Problem.None
        if (authenticating) return Problem.CardLocked
        if (value & 0x08) return Problem.TwoCards
        return Problem.BadReading
    }

    /**
     * Before a retry the card is scanned again. The problem that scan means:
     * no card (and no other problem) or a different card means the card
     * moved; the same card means none, so the retry can go ahead.
     */
    //% blockHidden=true
    export function problemAfterRescan(id: string, firstId: string, scanError: Problem): Problem {
        if (id == "") return scanError == Problem.None ? Problem.CardMoved : scanError
        if (id != firstId) return Problem.CardMoved
        return Problem.None
    }

    /** True when trying the same card again can help. */
    //% blockHidden=true
    export function worthRetrying(error: Problem): boolean {
        return error != Problem.None && error != Problem.UnsupportedCard
            && error != Problem.NotFound
    }

    /** True when the reader is on a Click socket. */
    //% blockHidden=true
    export function isMikroBus(connection: Connection): boolean {
        return connection == Connection.MikroBusA || connection == Connection.MikroBusB
    }

    /** Map an I/O header connection to the micro:bit chip-select pin. */
    //% blockHidden=true
    export function pinFor(connection: Connection): DigitalPin {
        if (connection == Connection.P0) return DigitalPin.P0
        if (connection == Connection.P1) return DigitalPin.P1
        if (connection == Connection.P2) return DigitalPin.P2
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
    export function problemForUid(answer: number[]): Problem {
        if (answer.length != 5) return Problem.BadReading
        if (!bccOk(answer)) return Problem.BadReading
        if (answer[0] == CASCADE_TAG) return Problem.UnsupportedCard
        return Problem.None
    }

    /** ISO/IEC 14443-3 CRC_A of the bytes: [low byte, high byte]. */
    //% blockHidden=true
    export function crcA(data: number[]): number[] {
        let crc = 0x6363
        for (const b of data) {
            let ch = (b ^ (crc & 0xff)) & 0xff
            ch = (ch ^ (ch << 4)) & 0xff
            crc = ((crc >> 8) ^ (ch << 8) ^ (ch << 3) ^ (ch >> 4)) & 0xffff
        }
        return [crc & 0xff, (crc >> 8) & 0xff]
    }

    /** The bytes followed by their CRC_A. */
    //% blockHidden=true
    export function withCrc(data: number[]): number[] {
        return data.concat(crcA(data))
    }

    /** True when the last two bytes are the CRC_A of the bytes before them. */
    //% blockHidden=true
    export function crcOk(answer: number[]): boolean {
        if (answer.length < 3) return false
        const n = answer.length - 2
        const crc = crcA(answer.slice(0, n))
        return crc[0] == answer[n] && crc[1] == answer[n + 1]
    }

    /** True when a card answer is the 4-bit MIFARE ACK (0xA). */
    //% blockHidden=true
    export function ackOk(answer: number[]): boolean {
        return answer != null && answer.length == 1 && (answer[0] & 0x0f) == 0x0a
    }

    /**
     * Text as the 48 bytes stored in the text blocks: one byte per
     * character, cut at 48, padded with spaces.
     */
    //% blockHidden=true
    export function textToBytes(text: string): number[] {
        const bytes: number[] = []
        for (let i = 0; i < MAX_TEXT_LENGTH; i++) {
            bytes.push(i < text.length ? text.charCodeAt(i) & 0xff : 32)
        }
        return bytes
    }

    /** The text stored in the text blocks, without the trailing padding. */
    //% blockHidden=true
    export function bytesToText(bytes: number[]): string {
        let end = bytes.length
        while (end > 0 && (bytes[end - 1] == 32 || bytes[end - 1] == 0)) end--
        let text = ""
        for (let i = 0; i < end; i++) text += String.fromCharCode(bytes[i])
        return text
    }

    /** SPI bytes that write the data into the FIFO in one transfer. */
    //% blockHidden=true
    export function fifoWriteFrame(data: number[]): number[] {
        return [writeAddress(FIFO_DATA_REG)].concat(data)
    }

    /**
     * SPI bytes that read `count` FIFO bytes in one transfer: the read
     * address repeated, then 0. Byte i + 1 clocked in is FIFO byte i.
     */
    //% blockHidden=true
    export function fifoReadFrame(count: number): number[] {
        const frame: number[] = []
        for (let i = 0; i < count; i++) frame.push(readAddress(FIFO_DATA_REG))
        frame.push(0)
        return frame
    }

    /**
     * One RC522 reader.
     *
     * Create it with `createReader`. The reader is set up on first use, and
     * set up again later if it was not found, so it can be plugged in after
     * the program starts.
     */
    export class Reader {
        private click: boolean
        private port: UNBdevBoard.Port
        private cs: DigitalPin
        private ready = false
        private error = Problem.None
        private lastId = ""
        private uid: number[] = []
        private present = false
        private misses = 0
        private polling = false
        private busy = false
        private handler: (cardId: string) => void = null

        constructor(connection: Connection) {
            this.click = isMikroBus(connection)
            this.port = connection == Connection.MikroBusB
                ? UNBdevBoard.Port.ClickB : UNBdevBoard.Port.ClickA
            this.cs = pinFor(connection)
        }

        /** Check whether a card is on the reader. */
        //% blockId=unbdev_rfid_is_card_present
        //% block="is a card on $this?"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Read"
        //% weight=90
        //% help=github:unbdev-rfid/docs/reference/rfid/is-card-present
        isCardPresent(): boolean {
            this.lock()
            const id = this.scan()
            this.unlock()
            return id != ""
        }

        /** Read the ID of the card on the reader, or "" when there is none. */
        //% blockId=unbdev_rfid_card_id
        //% block="$this card ID"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Read"
        //% weight=85
        //% help=github:unbdev-rfid/docs/reference/rfid/card-id
        cardId(): string {
            this.lock()
            const id = this.scan()
            this.unlock()
            return id
        }

        /** Run code once each time a card is placed on the reader. */
        // afterOnStart: MakeCode otherwise emits event blocks before "on
        // start", so the handler would be registered on a variable that is
        // still null.
        //% blockId=unbdev_rfid_on_card_scanned
        //% block="on $this card scanned"
        //% this.shadow=variables_get this.defl=rfidReader
        //% draggableParameters="reporter"
        //% afterOnStart=true
        //% group="Events"
        //% weight=70
        //% help=github:unbdev-rfid/docs/reference/rfid/on-card-scanned
        onCardScanned(handler: (cardId: string) => void): void {
            this.handler = handler
            this.startPolling()
        }

        /** The ID of the last card read, kept after the card is removed. */
        //% blockId=unbdev_rfid_last_card_id
        //% block="$this last card ID"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Read"
        //% weight=80
        //% help=github:unbdev-rfid/docs/reference/rfid/last-card-id
        lastCardId(): string {
            return this.lastId
        }

        /**
         * Read the text stored on the card on the reader, or "" when there
         * is no card or the read failed (see last problem).
         */
        //% blockId=unbdev_rfid_card_text
        //% block="$this card text"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Card text"
        //% weight=65
        //% help=github:unbdev-rfid/docs/reference/rfid/card-text
        cardText(): string {
            this.lock()
            let text = ""
            const id = this.scan()
            if (id != "") {
                const result = this.textOperation(id, null)
                if (result != null) text = result
            }
            this.unlock()
            return text
        }

        /**
         * Store text on a card: wait until a card is on the reader, then
         * write up to 48 characters. Check last problem to see whether it
         * worked.
         * @param text the text to store, eg: "hello"
         */
        //% blockId=unbdev_rfid_write_text
        //% block="write $text to card on $this"
        //% this.shadow=variables_get this.defl=rfidReader
        //% text.defl="hello"
        //% group="Card text"
        //% weight=60
        //% help=github:unbdev-rfid/docs/reference/rfid/write-text
        writeText(text: string): void {
            const bytes = textToBytes(text)
            while (true) {
                this.lock()
                const id = this.scan()
                if (id != "" || this.error != Problem.None) {
                    if (id != "") this.textOperation(id, bytes)
                    this.unlock()
                    return
                }
                this.unlock()
                basic.pause(100)
            }
        }

        /** Check whether the reader answers on SPI. */
        //% blockId=unbdev_rfid_is_connected
        //% block="is $this connected?"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Check"
        //% weight=40
        //% help=github:unbdev-rfid/docs/reference/rfid/is-connected
        isConnected(): boolean {
            this.lock()
            this.ready = false
            const ok = this.begin()
            this.unlock()
            return ok
        }

        /** The problem with the newest scan, or none. */
        //% blockId=unbdev_rfid_last_problem
        //% block="$this last problem"
        //% this.shadow=variables_get this.defl=rfidReader
        //% group="Check"
        //% weight=35
        //% help=github:unbdev-rfid/docs/reference/rfid/last-problem
        lastProblem(): Problem {
            return this.error
        }

        // Look for a card. Returns its ID, or "" when there is none or the
        // scan failed (see lastProblem). A card that has just been read is
        // left in the READY or ACTIVE state, which ignores the first wake-up
        // command; the second one finds it again. Call with the lock held.
        private scan(): string {
            let id = ""
            if (this.begin()) {
                this.error = Problem.None
                let answered = this.wakeUp()
                if (!answered && this.error == Problem.None) answered = this.wakeUp()
                if (answered) {
                    const answer = this.transceive([PICC_SEL_CL1, 0x20], 0x00)
                    if (answer) {
                        this.error = problemForUid(answer)
                        if (this.error == Problem.None) {
                            this.uid = answer
                            id = toHex(answer.slice(0, 4))
                        }
                    }
                }
            }
            if (id != "") this.lastId = id
            return id
        }

        // Read the card text (bytes null) or write it (the 48 bytes), trying
        // up to CARD_ATTEMPTS times so a small wobble does not fail. Before
        // each retry the card is scanned again: if it has gone, or another
        // card is there, the problem is CardMoved. Returns the text read ("" for
        // a write), or null with the problem in lastProblem. Call with the lock
        // held, after scan() found the card firstId.
        private textOperation(firstId: string, bytes: number[]): string {
            for (let attempt = 0; attempt < CARD_ATTEMPTS; attempt++) {
                if (attempt > 0) {
                    if (this.error == Problem.None) this.error = Problem.BadReading
                    if (!worthRetrying(this.error)) return null
                    basic.pause(RETRY_PAUSE_MS)
                    const id = this.scan()
                    const problem = problemAfterRescan(id, firstId, this.error)
                    if (problem != Problem.None) {
                        this.error = problem
                        return null
                    }
                }
                this.error = Problem.None
                let result: string = null
                if (this.openSector()) {
                    result = bytes ? this.writeTextBlocks(bytes) : this.readTextBlocks()
                }
                this.closeSector()
                if (result != null) return result
            }
            return null
        }

        private readTextBlocks(): string {
            let all: number[] = []
            for (const block of TEXT_BLOCKS) {
                const data = this.readBlock(block)
                if (!data) return null
                all = all.concat(data)
            }
            return bytesToText(all)
        }

        private writeTextBlocks(bytes: number[]): string {
            for (let b = 0; b < TEXT_BLOCKS.length; b++) {
                const chunk = bytes.slice(b * BLOCK_SIZE, (b + 1) * BLOCK_SIZE)
                if (!this.writeBlock(TEXT_BLOCKS[b], chunk)) return null
            }
            return ""
        }

        private wakeUp(): boolean {
            // Clear ValuesAfterColl so bits received after a collision are kept.
            this.writeRegister(COLL_REG, this.readRegister(COLL_REG) & 0x7f)
            const answer = this.transceive([PICC_WUPA], 0x07)
            return answer != null && answer.length == 2
        }

        // Select the card found by scan() and log in to sector 2 with the
        // factory key. Returns false (error set) when that fails.
        private openSector(): boolean {
            const select = this.transceive(withCrc([PICC_SEL_CL1, 0x70].concat(this.uid)), 0x00)
            if (!select || select.length != 3 || !crcOk(select)) {
                if (this.error == Problem.None) this.error = Problem.BadReading
                return false
            }
            const auth = [PICC_AUTH_KEY_A, TEXT_BLOCKS[0]].concat(DEFAULT_KEY)
                .concat(this.uid.slice(0, 4))
            this.runCommand(CMD_MF_AUTHENT, auth, 0x00)
            if (this.error == Problem.None
                && (this.readRegister(STATUS2_REG) & 0x08) == 0) {    // MFCrypto1On
                this.error = Problem.CardLocked
            }
            return this.error == Problem.None
        }

        private closeSector(): void {
            this.writeRegister(STATUS2_REG, this.readRegister(STATUS2_REG) & ~0x08)
        }

        private readBlock(block: number): number[] {
            const answer = this.transceive(withCrc([PICC_READ, block]), 0x00)
            if (!answer || answer.length != BLOCK_SIZE + 2 || !crcOk(answer)) {
                if (this.error == Problem.None) this.error = Problem.BadReading
                return null
            }
            return answer.slice(0, BLOCK_SIZE)
        }

        private writeBlock(block: number, data: number[]): boolean {
            // Never a sector trailer: those hold the keys and access bits.
            if (TEXT_BLOCKS.indexOf(block) < 0 || data.length != BLOCK_SIZE) return false
            if (!ackOk(this.transceive(withCrc([PICC_WRITE, block]), 0x00))
                || !ackOk(this.transceive(withCrc(data), 0x00))) {
                if (this.error == Problem.None) this.error = Problem.BadReading
                return false
            }
            return true
        }

        // Set up SPI and the chip. Returns false (error NotPresent) when the
        // chip does not answer.
        private begin(): boolean {
            if (this.ready) return true
            if (this.click) {
                const board = UNBdevBoard.Board.Integrated
                UNBdevBoard.spiSetMode(UNBdevBoard.SpiMode.Mode0, board, this.port)
                UNBdevBoard.spiSetChipSelect(UNBdevBoard.Pin.CS, board, this.port)
                // Hardware reset through the socket's RST pin.
                UNBdevBoard.setPinDirection(UNBdevBoard.Pin.RST,
                    UNBdevBoard.PinDirection.Output, board, this.port)
                UNBdevBoard.digitalWrite(UNBdevBoard.Pin.RST, 0, board, this.port)
                basic.pause(100)
                UNBdevBoard.digitalWrite(UNBdevBoard.Pin.RST, 1, board, this.port)
                basic.pause(50)
            } else {
                pins.spiPins(DigitalPin.P15, DigitalPin.P14, DigitalPin.P13)
                pins.spiFormat(8, 0)
                pins.spiFrequency(SPI_FREQUENCY)
                pins.digitalWritePin(this.cs, 1)
            }

            this.writeRegister(COMMAND_REG, CMD_SOFT_RESET)
            basic.pause(50)
            // Wait for the PowerDown bit to clear after the reset.
            for (let i = 0; i < 10 && (this.readRegister(COMMAND_REG) & 0x10) != 0; i++) basic.pause(10)

            if (!readerPresent(this.readRegister(VERSION_REG))) {
                this.error = Problem.NotFound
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
            this.error = Problem.None
            return true
        }

        // Send bytes to the card and return its answer. Returns null when no
        // card answered (error stays None) or on a fault (error set).
        private transceive(data: number[], bitFraming: number): number[] {
            return this.runCommand(CMD_TRANSCEIVE, data, bitFraming)
        }

        // Run a command that ends when the chip goes idle or receives an
        // answer: Transceive, or MFAuthent. Returns the FIFO contents.
        private runCommand(command: number, data: number[], bitFraming: number): number[] {
            this.writeRegister(COMMAND_REG, CMD_IDLE)
            this.writeRegister(COM_IRQ_REG, 0x7f)       // clear interrupt flags
            this.writeRegister(FIFO_LEVEL_REG, 0x80)    // flush the FIFO
            this.writeFifo(data)
            this.writeRegister(BIT_FRAMING_REG, bitFraming)
            this.writeRegister(COMMAND_REG, command)
            if (command == CMD_TRANSCEIVE) {
                this.writeRegister(BIT_FRAMING_REG, bitFraming | 0x80)  // StartSend
            }

            const start = input.runningTime()
            while (true) {
                const irq = this.readRegister(COM_IRQ_REG)
                if (irq & 0x30) break                   // RxIRq or IdleIRq: done
                if (irq & 0x01) {                       // TimerIRq: no answer
                    if (command == CMD_MF_AUTHENT) this.error = Problem.CardLocked
                    return null
                }
                if (input.runningTime() - start > TRANSCEIVE_TIMEOUT_MS) {
                    this.error = Problem.NotAnswering
                    this.ready = false
                    return null
                }
            }
            if (command == CMD_TRANSCEIVE) this.writeRegister(BIT_FRAMING_REG, bitFraming)

            const problem = problemForErrorReg(this.readRegister(ERROR_REG), command == CMD_MF_AUTHENT)
            if (problem != Problem.None) {
                this.error = problem
                return null
            }
            return this.readFifo(this.readRegister(FIFO_LEVEL_REG) & 0x7f)
        }

        // FIFO bursts: the MFRC522 accepts several data bytes after one
        // address byte (datasheet 8.1.2), so a whole frame is one SPI
        // transfer, which matters on the Click route where each transfer is
        // a controller command.
        private writeFifo(data: number[]): void {
            if (data.length == 0) return
            const frame = fifoWriteFrame(data)
            if (this.click) {
                UNBdevBoard.spiWriteBuffer(pins.createBufferFromArray(frame),
                    UNBdevBoard.Board.Integrated, this.port)
                return
            }
            pins.digitalWritePin(this.cs, 0)
            for (const b of frame) pins.spiWrite(b)
            pins.digitalWritePin(this.cs, 1)
        }

        private readFifo(count: number): number[] {
            const answer: number[] = []
            if (count == 0) return answer
            const frame = fifoReadFrame(count)
            if (this.click) {
                const reply = UNBdevBoard.transfer(UNBdevBoard.Board.Integrated, this.port, 0,
                    UNBdevBoard.Module.SPI, SPI_READ_BULK_CS,
                    pins.createBufferFromArray(frame), frame.length)
                for (let i = 1; i < frame.length; i++) answer.push(reply.getNumber(NumberFormat.UInt8LE, i))
                return answer
            }
            pins.digitalWritePin(this.cs, 0)
            for (let i = 0; i < frame.length; i++) {
                const value = pins.spiWrite(frame[i])
                if (i > 0) answer.push(value)
            }
            pins.digitalWritePin(this.cs, 1)
            return answer
        }

        private writeRegister(register: number, value: number): void {
            if (this.click) {
                UNBdevBoard.spiWriteBuffer(
                    pins.createBufferFromArray([writeAddress(register), value & 0xff]),
                    UNBdevBoard.Board.Integrated, this.port)
                return
            }
            pins.digitalWritePin(this.cs, 0)
            pins.spiWrite(writeAddress(register))
            pins.spiWrite(value)
            pins.digitalWritePin(this.cs, 1)
        }

        private readRegister(register: number): number {
            if (this.click) {
                return UNBdevBoard.transfer(UNBdevBoard.Board.Integrated, this.port, 0,
                    UNBdevBoard.Module.SPI, SPI_READ_BULK_CS,
                    pins.createBufferFromArray([readAddress(register), 0]), 2)
                    .getNumber(NumberFormat.UInt8LE, 1)
            }
            pins.digitalWritePin(this.cs, 0)
            pins.spiWrite(readAddress(register))
            const value = pins.spiWrite(0)
            pins.digitalWritePin(this.cs, 1)
            return value
        }

        // Only one fiber may use the reader at a time: begin() and the card
        // operations pause, so a second fiber could otherwise interleave its
        // SPI transfers.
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
                    const id = reader.cardId()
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
    //% block="UNBdev.board RFID reader on $connection"
    //% connection.defl=UNBdevRFID.Connection.MikroBusA
    //% blockSetVariable="rfidReader"
    //% group="Read"
    //% weight=100
    //% help=github:unbdev-rfid/docs/reference/rfid/create
    export function createReader(connection: Connection): Reader {
        return new Reader(connection)
    }
}
