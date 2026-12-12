// Definição do serviço para renovação de credenciais do app

import { ILicenseSearchRepository } from "@repository/License.repository.js"
import { IPayloadSearchRepository, IPayloadManagementRepository } from "@repository/Payload.repository.js"
import { IProductSearchRepository, IProductManagementRepository } from "@repository/Product.repository.js"

import { IPayload, CreatePayload, GeneratePayloadToken, ValidatePayload } from "@resources/shared/services/Payload.js"

import License from "@resources/types/License.js"
import IPayloadModel from "@database/models/IPayload.model.js"

import TransactionManager from "@database/TransactionManager.js"

import Fingerprint from "@utils/services/Fingerprint.js"
import ServerException from "@utils/Exception/ServerException.js"
import Product from "@resources/types/Product.js"

// Exceções do serviço "Refresh Payload"
enum RefreshPayloadServiceException {
    ProductNotExists = 5401,
    ProductNotActivated,
    InvalidPayload,
    ProductServerMismatch,
    AbnormalFingerprint,
    UnexpectedError
}

// Propriedades para executar o serviço "Refresh Payload"
interface IRefreshPayloadServiceProps {
    payload: IPayload,
    buildID: string,
    installID: string,
    fingerprint: string
}

// Dados exporttados pelo serviço "Refresh Payload"
interface IRefreshPayloadServiceExport {
    export: {
        payload: IPayload,
        token: string
    }
}

class RefreshPayloadService {
    private licenseSearchRepository: ILicenseSearchRepository
    private payloadSearchRepository: IPayloadSearchRepository
    private productSearchRepository: IProductSearchRepository
    private payloadManagementRepository: IPayloadManagementRepository
    private productManagementRepository: IProductManagementRepository
    private transactionManager: TransactionManager

    constructor(
        licenseSearchRepository: ILicenseSearchRepository,
        payloadSearchRepository: IPayloadSearchRepository,
        productSearchRepository: IProductSearchRepository,
        payloadManagementRepository: IPayloadManagementRepository,
        productManagementRepository: IProductManagementRepository,
        transactionManager: TransactionManager
    ) {
        this.licenseSearchRepository = licenseSearchRepository
        this.payloadSearchRepository = payloadSearchRepository
        this.productSearchRepository = productSearchRepository
        this.payloadManagementRepository = payloadManagementRepository
        this.productManagementRepository = productManagementRepository
        this.transactionManager = transactionManager
    }

    Load(props: IRefreshPayloadServiceProps): IRefreshPayloadServiceExport {
        // Verifica se o produto existe

        let product = this.productSearchRepository.FindProductByInstallID(props.installID)

        if (!product) {
            throw new ServerException(RefreshPayloadServiceException.ProductNotExists, {
                message: "O produto não existe para esse ID de instalação."
            })
        }
        
        // Verifica se o produto está ativado

        if (!product.isActivated) {
            throw new ServerException(RefreshPayloadServiceException.ProductNotActivated, {
                message: "O produto especificado não está ativado."
            })
        }

        // Valida o payload recebido com o token salvo no servidor

        let payload = this.payloadSearchRepository.FindPayloadByInstallID(props.installID) as IPayloadModel;
        let license = this.licenseSearchRepository.FindLicenseByProduct(product) as License

        let token = payload.token;

        let isValid = ValidatePayload(props.payload, payload.algorithm, payload.encoding as BufferEncoding, token, license.secrets.publicKey)

        if (!isValid) {
            throw new ServerException(RefreshPayloadServiceException.InvalidPayload, {
                message: "O payload informado não pertence a este produto."
            })
        }

        // Verifica se as informações do payload e do produto são equiparáveis

        // O fingerprint inserido no Payload já foi validado através do token do Payload.
        // Agora, se o ID de instalação for diferente do informado no Payload (que é válido), significa que houve adulteração de dados em algum nível.
        
        if (props.installID != props.payload.installID || props.buildID != product.buildID) {
            throw new ServerException(RefreshPayloadServiceException.ProductServerMismatch, {
                message: "Há divergência entre os dados de instalação informados."
            })
        }

        // Verifica se o fingerprint é válido
        // O serviço considera uma margem de erro caso o computador tenha, em algum momento, sofrido alteração de peças
        // O sistema tolera apenas 40% de diferença entre o fingerprint conhecido e o informado

        let similarity = Fingerprint.AnalyseFingerprint(product.fingerprint, props.fingerprint)

        if (similarity < 0.6) {
            throw new ServerException(RefreshPayloadServiceException.AbnormalFingerprint, {
                message: "O produto não pode ser reativado para uma máquina diferente da instalação original."
            })
        }

        // O sistema gera um novo payload para a instalação

        let newPayload = CreatePayload({ installID: props.installID, fingerprint: props.fingerprint })
        let newToken = GeneratePayloadToken(newPayload, license.secrets.privateKey)

        // Salvando novos dados antes de enviar para o client

        // Atualiza o fingerprint do produto
        // Atualiza as informações do payload

        function Transaction(...args: any[]) {
            let productManagementRepository = args[0] as IProductManagementRepository
            let payloadManagementRepository = args[1] as IPayloadManagementRepository

            let product = args[2] as Product
            let fingerprint = args[3] as string

            let payload = args[4] as IPayload
            let token = args[5] as string

            let productSuccess = productManagementRepository.UpdateInstallInfo(product, product.installID, fingerprint)
            let payloadSuccess = payloadManagementRepository.UpdatePayload(payload, token)

            // Lança um erro caso a operação tenha sido mal sucedida, cancelando a operação e o serviço

            if (!(productSuccess && payloadSuccess)) {
                throw new ServerException(RefreshPayloadServiceException.UnexpectedError, {
                    message: "Não foi realizar a reativação do produto.",
                    cause: "Erro inesperado."
                })
            }
        }

        this.transactionManager.Load(
            Transaction,
            this.productManagementRepository,
            this.payloadManagementRepository,
            product, props.fingerprint, newPayload, newToken
        )

        // Retorna o novo payload e token para o client

        return { 
            export: {
                payload: newPayload,
                token: newToken
            }
        }
    }
}

export default RefreshPayloadService
export { RefreshPayloadServiceException }
