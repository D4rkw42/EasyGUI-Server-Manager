import { Request, Response } from "express"
import z from "zod"

import RefreshPayloadService, { RefreshPayloadServiceException } from "@services/RefreshPayload/RefreshPayloadService.js"
import ServerException from "@utils/Exception/ServerException.js"

import Logger from "@utils/Logger.js"

import { IPayload } from "@resources/shared/services/Payload.js"

/**
 * Request do serviço "CreateProduct"
 */
type RefreshPayloadRequest = Request<
    Record<string, never>,
    any,
    IRefreshPayloadBody,
    Record<string, never>
>

/**
 * Body do serviço "CreateProduct"
 */
interface IRefreshPayloadBody {
    payload?: IPayload
    buildID: string
    installID: string
    fingerprint: string
}

/**
 * Controla as requisições HTTP do serviço "RefreshPayload"
 */
class RefreshPayloadController {
    private refreshPayloadService: RefreshPayloadService

    constructor(refreshPayloadService: RefreshPayloadService) {
        this.refreshPayloadService = refreshPayloadService
    }

    /**
     * Controla as requisições HTTP do endpoint HTTP do serviço "RefreshPayload"
     * 
     * @param req ``RefreshPayloadRequest`` Request template originado da biblioteca ``express.js``
     * @param res ``Response`` Response originado da biblioteca ``express.js``
     */
    handle(req: RefreshPayloadRequest, res: Response) {
        // loggers

        const errorLogger = new Logger(process.env.ERROR_LOG_FILE ?? ".log.txt")
        const operationLogger = new Logger(process.env.OPERATION_LOG_FILE ?? ".log.txt")

        let payload = req.body.payload
        let buildID = req.body.buildID
        let installID = req.body.installID
        let fingerprint = req.body.fingerprint

        // Validação separada para payload

        let pInstallID = payload?.installID
        let pLaunchedAt = payload?.launchedAt
        let pFingerprint = payload?.fingerprint
        let pAlgorithm = payload?.algorithm
        let pEncoding = payload?.encoding

        let payloadSchema = z.object({
            installID: z.string("Valor inválido.").nonempty("Campo vazio."),
            launchedAt: z.string("Valor inválido.").nonempty("Campo vazio."),
            fingerprint: z.string("Valor inválido.").nonempty("Campo vazio."),
            algorithm: z.string("Valor inválido.").nonempty("Campo vazio."),
            encoding: z.string("Valor inválido.").nonempty("Campo vazio.")
        })

        // Validação dos demais dados

        let productInfoSchema = z.object({
            buildID: z.string("Valor inválido.").nonempty("Campo vazio."),
            installID: z.string("Valor inválido.").nonempty("Campo vazio."),
            fingerprint: z.string("Valor inválido.").nonempty("Campo vazio.")
        })

        //

        let payloadParse = payloadSchema.safeParse({
            installID: pInstallID,
            launchedAt: pLaunchedAt,
            fingerprint: pFingerprint,
            algorithm: pAlgorithm,
            encoding: pEncoding
        })

        let productInfoParse = productInfoSchema.safeParse({ buildID, installID, fingerprint })

        // Dados inválidos no Payload // Bad Request  
        if (!payloadParse.success) {
            return res.status(400).json({
                message: "Dados inválidos.",
                description: payloadParse.error.issues
            })
        }

        // Dados inválidosnas informações do produto // Bad Request  
        if (!productInfoParse.success) {
            return res.status(400).json({
                message: "Dados inválidos.",
                description: productInfoParse.error.issues
            })
        }

        //

        try {
            let data = this.refreshPayloadService.Load({
                payload: payload!,
                buildID: buildID,
                installID: installID,
                fingerprint: fingerprint
            })

            operationLogger.EmitLog({
                origin: "HTTP:RefreshPayload",
                content: `O Produto ${productInfoParse.data.buildID} foi recuperado com sucesso.`
            })

            // Produto reativado com sucesso // Ok
            return res.status(200).json({
                message: "Produto recuperado com sucesso!",
                payload: data.export.payload,
                token: data.export.token
            })
        } catch (err: unknown) {
            if (err instanceof ServerException) {
                switch (err.exception) {
                    // Produto não existe // Not Found
                    case RefreshPayloadServiceException.ProductNotExists:
                        return res.status(404).json({ message: err.Formated })

                    // Produto não ativado // Conflict
                    case RefreshPayloadServiceException.ProductNotActivated:
                        return res.status(409).json({ message: err.Formated })
                        
                    // Payload inválido // Conflict
                    case RefreshPayloadServiceException.InvalidPayload:
                        return res.status(409).json({ message: err.Formated })

                    // Informações do client divergem do servidor // Conflict
                    case RefreshPayloadServiceException.ProductServerMismatch:
                        return res.status(409).json({ message: err.Formated })

                    // Fingerprint não autorizado // Conflict
                    case RefreshPayloadServiceException.AbnormalFingerprint:
                        return res.status(409).json({ message: err.Formated })

                    // Erro inesperado // Internal Server Error
                    case RefreshPayloadServiceException.UnexpectedError:
                        return res.status(500).json({ message: err.Formated })
                }
            }

            if (err instanceof Error) {
                errorLogger.EmitLog({ 
                    content: err.message + (err.cause? `. Cause: ${err.cause}` : ""),
                    origin: "HTTP:RefreshPayload",
                    exception: err.name
                 })
            }

            return res.status(500).json({ message: "Erro inesperado." }) // Internal Server Error
        }
    }
}

export default RefreshPayloadController
export type { RefreshPayloadRequest }
