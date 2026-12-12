import fs from "node:fs"

import LaunchServerException from "@utils/LaunchServerException.js"
import ExceptionList from "@utils/Exception/ExceptionList.js"

/**
 * Criação de diretórios necessários em runtime
 */
function SetupDirectories() {
    let dirs = ["DATA_DIR", "LOG_DIR"]

    for (let dir of dirs) {
        if (process.env[dir] === "" || process.env[dir] == undefined) {
            LaunchServerException("ServerStartUp", ExceptionList.MandatoryDirCreationFailure, { 
                message: "Não foi possível realizar a criação das pastas internas do servidor",
                cause: `O identificador ${dir} é inválido`
             })
        }

        fs.mkdirSync(process.env[dir]!, { recursive: true })
    }
}

/**
 * Executa todas as configurações de setup
 */
function Setup() {
    SetupDirectories()
}

export default Setup
