// Função auxiliar para lançar uma exceção no servidor e registrar o log simultaneamente

import Global from "@server/global.js"
import ServerException, { IServerExceptionDescription } from "@utils/Exception/ServerException.js"

/**
 * Gera um registro de log de erro e lança um erro no servidor
 * 
 * @param origin ``string`` A origem do erro no servidor.
 * @param exception ``number`` Um número único de identifica a exceção
 * @param description ``IServerExceptionDescription`` A descrição do ocorrido
 * @throws ``ServerException`` Lança a exceção no servidor
 */
function LaunchServerException(origin: string, exception: number, description: IServerExceptionDescription) {
    const err = new ServerException(exception, description)

    Global.ErrorLogger.EmitLog({ 
        origin: origin,
        exception: exception,
        content: err.Formated
     })

     throw err
}

export default LaunchServerException
