// Lista de todas as exceções catalogadas no servidor

enum ExceptionList {
    // System - relacionado à recursos fundamentais globais (1xx)

    UnexpectedError = 101,  // Erro inesperado
    FileReadingFailure,     // Falha em leitura de arquivo

    // ServerStartup - relacionado à inicialização do servidor (10xx)

    MandatoryDirCreationFailure = 1001, // Falha na criação de uma pasta na inicialização do servidor

    // DatabaseSystem - relacionado às definições básicas de um Banco de Dados (11xx)

    IncompleteDatabaseConfiguration = 1101, //Configuração incompleta do banco de dados
    DatabaseNotConfigured                   // Tentativa de executar operação de um banco de dados sem configurá-lo
}

export default ExceptionList
