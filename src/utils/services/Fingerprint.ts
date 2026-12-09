// Classe auxiliar para análise de fingerprints

class Fingerprint {

    /**
     * Analisa dois fingerprints hashes e retorna a similaridade
     *
     * @param original ``string`` O fingerprint original salvo em servidor
     * @param test ``string`` O fingerprint enviado pelo client para teste
     * @returns ``Number`` A similaridade entre 0 (diferente) e 1 (semelhante)
     * 
     */ 
    static AnalyseFingerprint(original: string, test: string): number {
        let fingerprintOriginal = original.split(".")
        let fingerprintTest = test.split(".")

        let fpOriginalLength = fingerprintOriginal.length
        let fpTestLength = fingerprintTest.length

        let safeLength = (fpOriginalLength > fpTestLength)? fpTestLength : fpOriginalLength
        let largerLength = (fpOriginalLength < fpTestLength)? fpTestLength : fpOriginalLength

        let similar = 0

        for (let i = 0; i < safeLength; ++i) {
            if (fingerprintOriginal[i] == fingerprintTest[i]) {
                similar++
            }
        }

        return similar / largerLength
    }
}

export default Fingerprint
