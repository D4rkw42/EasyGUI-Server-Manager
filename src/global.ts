// Instanciamento global de recursos básicos do servidor

import Logger from "@utils/Logger.js";

// Loggers globais

const ErrorLogger = new Logger(process.env.ERROR_LOG_FILE ?? ".log.txt")        // Logger para emissão de erros
const WarningLogger = new Logger(process.env.WARNING_LOG_FILE ?? ".log.txt")
const ServiceLogger = new Logger(process.env.SERVICE_LOG_FILE ?? ".log.txt")    // Logger para registro de serviços

//

const Global = { ErrorLogger, WarningLogger, ServiceLogger }

export default Global
