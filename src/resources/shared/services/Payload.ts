// Definições gerais de Payloads e Tokens manipulados pelo servidor

import * as crypto from "node:crypto"

import { OpenJsonConfig } from "@utils/Config.js"
import { DateTime } from "luxon"

/**
 * Representação do payload retornado pelo servidor
 */
interface IPayload {
    installID: string
    launchedAt: string
    fingerprint: string
    algorithm: string
    encoding: BufferEncoding
}

/**
 * Formato de dia e hora dos timestamps
 */
const PAYLOAD_TIMESTAMP_FORMAT = "FFFF"

/**
 * Propriedades para criação do Payload
 */
interface ICreatePayloadProps {
    installID: string
    fingerprint: string
}

/** Algoritmos que precisam de null nas funções de hash */
const NULL_METHOD_ALGORITHMS = ["ed25519", "ed448", "ml-dsa"]


//

/**
 * Normaliza payloads para manter sempre o mesmo formato.
 * 
 * @param payload ``IPayload`` Payload a ser normalizado.
 * @return ``IPayload`` Payload normalizado.
 */
function NormalizePayloadShape(payload: IPayload): IPayload {
    return {
        installID: payload.installID,
        launchedAt: payload.launchedAt,
        fingerprint: payload.fingerprint,
        algorithm: payload.algorithm,
        encoding: payload.encoding
    }
}

//

/**
 * Cria um payload com base nas informações passadas
 * 
 * @param props ``ICreatePayloadProps`` Propriedades necessárias: ``installID`` (``string``) - id de instalação do produto, ``mode`` - modo de licenciamento.
 * @return ``IPayload``
 */
function CreatePayload(props: ICreatePayloadProps): IPayload {
    let payload: any = {
        installID: props.installID,
        fingerprint: props.fingerprint
    }

    let config = OpenJsonConfig("config.json")
    let payloadConfig = OpenJsonConfig("services/payload.json")

    let launch = DateTime.local().setLocale(payloadConfig.timestamp.locale as string).setZone(config.timezone as string)

    payload.launchedAt = launch.toFormat(PAYLOAD_TIMESTAMP_FORMAT)

    payload.algorithm = payloadConfig.algorithm as string
    payload.encoding = payloadConfig.encoding as BufferEncoding

    return NormalizePayloadShape(payload) as IPayload
}

//

/**
 * Gera um token hash do Payload
 * 
 * @param payload
 */
function GeneratePayloadToken(payload: IPayload, privateKey: string): string {
    payload = NormalizePayloadShape(payload)

    let content = JSON.stringify(payload)

    try {
        crypto.createPrivateKey(privateKey)
    } catch {
        throw new Error("Chave privada inválida.")
    }

    let algorithm = NULL_METHOD_ALGORITHMS.includes(payload.algorithm as string)? null : payload.algorithm

    let token

    try {
        token = crypto.sign(algorithm, Buffer.from(content), privateKey)
    } catch {
        throw new Error("Chaves e algorítmo são incompatíveis.")
    }

    return token.toString(payload.encoding)
}

/**
 * Verifica se um payload é válido para determinado token
 * 
 * @param payload ``IPayload`` Payload a ser analisado.
 * @param token ``string`` Token do payload verdadeiro.
 * @param publicKey ``string`` A chave pública para análise.
 * @returns ``boolean`` Se o payload é válido.
 */
function ValidatePayload(payload: IPayload, algorithm: string, encoding: BufferEncoding, token: string, publicKey: string): boolean {
    payload = NormalizePayloadShape(payload)

    let content = JSON.stringify(payload)

    try {
        crypto.createPublicKey(publicKey)
    } catch {
        throw new Error("Chave pública inválida.")
    }

    let algorithmConfig = NULL_METHOD_ALGORITHMS.includes(algorithm)? null : algorithm

    try {
        return crypto.verify(algorithmConfig, Buffer.from(content), publicKey, Buffer.from(token, encoding))
    } catch {
        throw new Error("Chaves e algoritmo são incompatíveis.")
    }
}

export type { IPayload }
export { CreatePayload, GeneratePayloadToken, ValidatePayload }
