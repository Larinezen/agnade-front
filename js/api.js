/* js/api.js */

/**
 * URL base da API C# ASP.NET Core
 * Configure de acordo com a porta que sua API local está executando
 */
const API_BASE_URL = 'https://localhost:7016';

/**
 * Auxiliar genérico para realizar requisições à API.
 * Trata o envio de JSON no body, cabeçalhos comuns e tratamento de falhas de rede.
 */
async function requestApi(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    const defaultHeaders = {
        'Accept': 'application/json',
    };
    
    if (options.body && !(options.body instanceof FormData)) {
        defaultHeaders['Content-Type'] = 'application/json';
        if (typeof options.body === 'object') {
            options.body = JSON.stringify(options.body);
        }
    }
    
    options.headers = {
        ...defaultHeaders,
        ...options.headers
    };
    
    try {
        const startTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const response = await fetch(url, options);
        
        if (response.status === 204) {
            return null;
        }
        
        if (!response.ok) {
            let errorMsg = `Erro na requisição: Código ${response.status}`;
            try {
                const errData = await response.json();
                errorMsg = errData.erro || errData.message || errorMsg;
            } catch (e) {
                // Resposta sem JSON
            }
            throw new Error(errorMsg);
        }
        
        try {
            const data = await response.json();
            const endTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            const duration = (endTime - startTime).toFixed(1);
            console.log(`[API] ${options.method || 'GET'} ${url} -> ${response.status} (${duration} ms)`);
            return data;
        } catch (e) {
            const endTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            const duration = (endTime - startTime).toFixed(1);
            console.log(`[API] ${options.method || 'GET'} ${url} -> ${response.status} (${duration} ms) - no-json`);
            return null;
        }
    } catch (error) {
        try {
            const endTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            const duration = (endTime - startTime).toFixed(1);
            console.log(`[API] ${options.method || 'GET'} ${url} -> ERROR (${duration} ms)`, error);
        } catch (e) {
            // ignore
        }
        if (error.name === 'TypeError') {
            console.error('Falha de rede ao se conectar à API:', error);
            throw new Error('Não foi possível conectar ao servidor. Certifique-se de que a API está rodando em https://localhost:7016');
        }
        throw error;
    }
}

/**
 * Consulta as informações de um CEP através do endpoint backend da clínica.
 * Utiliza o endpoint /api/Cep/{cep}
 */
async function buscarCep(cep) {
    const cepSanitizado = cep.replace(/\D/g, '');

    if (cepSanitizado.length !== 8) {
        throw new Error('CEP inválido. O CEP deve conter exatamente 8 dígitos.');
    }

    const data = await requestApi(`/api/Cep/${cepSanitizado}`);
    
    if (data && data.erro) {
        throw new Error(data.mensagemErro || 'CEP não encontrado na base de dados.');
    }

    return data;
}

/* ==========================================================================
   FUNÇÕES DE PROPRIETÁRIOS (CLIENTES) - GET, POST, PUT, DELETE
   ========================================================================== */

async function buscarProprietarios() {
    return await requestApi('/api/Proprietario');
}

async function buscarProprietarioPorCpf(cpf) {
    const cpfSanitizado = cpf.replace(/\D/g, '');
    return await requestApi(`/api/Proprietario/${cpfSanitizado}`);
}

async function criarProprietario(proprietario) {
    return await requestApi('/api/Proprietario', {
        method: 'POST',
        body: proprietario
    });
}

async function atualizarProprietario(cpf, proprietario) {
    const cpfSanitizado = cpf.replace(/\D/g, '');
    return await requestApi(`/api/Proprietario/${cpfSanitizado}`, {
        method: 'PUT',
        body: proprietario
    });
}

async function excluirProprietario(cpf) {
    const cpfSanitizado = cpf.replace(/\D/g, '');
    return await requestApi(`/api/Proprietario/${cpfSanitizado}`, {
        method: 'DELETE'
    });
}

/* ==========================================================================
   FUNÇÕES DE PACIENTES (PETS) - GET, POST, PUT, DELETE
   ========================================================================== */

async function buscarPacientes() {
    return await requestApi('/api/Paciente');
}

async function buscarPacientePorId(id) {
    return await requestApi(`/api/Paciente/${id}`);
}

async function criarPaciente(paciente) {
    return await requestApi('/api/Paciente', {
        method: 'POST',
        body: paciente
    });
}

async function atualizarPaciente(id, paciente) {
    return await requestApi(`/api/Paciente/${id}`, {
        method: 'PUT',
        body: paciente
    });
}

async function excluirPaciente(id) {
    return await requestApi(`/api/Paciente/${id}`, {
        method: 'DELETE'
    });
}

/* ==========================================================================
   FUNÇÕES DE AGENDA (CONSULTAS) - GET, POST, PUT, DELETE
   ========================================================================== */

/**
 * Busca todos os agendamentos registrados.
 * GET /api/Agenda
 */
async function buscarAgendamentos() {
    return await requestApi('/api/Agenda');
}

/**
 * Busca um agendamento específico pelo número do protocolo.
 * GET /api/Agenda/{protocolo}
 */
async function buscarAgendamentoPorProtocolo(protocolo) {
    return await requestApi(`/api/Agenda/${protocolo}`);
}

/**
 * Cria um novo agendamento.
 * POST /api/Agenda
 */
async function criarAgendamento(agendamento) {
    return await requestApi('/api/Agenda', {
        method: 'POST',
        body: agendamento
    });
}

/**
 * Atualiza um agendamento existente pelo seu protocolo.
 * PUT /api/Agenda/{protocolo}
 */
async function atualizarAgendamento(protocolo, agendamento) {
    return await requestApi(`/api/Agenda/${protocolo}`, {
        method: 'PUT',
        body: agendamento
    });
}

/**
 * Remove/Cancela um agendamento pelo seu protocolo.
 * DELETE /api/Agenda/{protocolo}
 */
async function excluirAgendamento(protocolo) {
    return await requestApi(`/api/Agenda/${protocolo}`, {
        method: 'DELETE'
    });
}

/* ==========================================================================
   FUNÇÕES DE PROFISSIONAIS (VETERINÁRIOS) - GET, POST, PUT, DELETE
   ========================================================================== */

/**
 * Busca todos os profissionais cadastrados.
 * GET /api/Profissional
 */
async function buscarProfissionais() {
    return await requestApi('/api/Profissional');
}

/**
 * Cadastra um novo profissional.
 * POST /api/Profissional
 */
async function criarProfissional(profissional) {
    return await requestApi('/api/Profissional', {
        method: 'POST',
        body: profissional
    });
}

/**
 * Atualiza um profissional existente.
 * PUT /api/Profissional/{id}
 */
async function atualizarProfissional(id, profissional) {
    return await requestApi(`/api/Profissional/${id}`, {
        method: 'PUT',
        body: profissional
    });
}

/**
 * Remove um profissional.
 * DELETE /api/Profissional/{id}
 */
async function excluirProfissional(id) {
    return await requestApi(`/api/Profissional/${id}`, {
        method: 'DELETE'
    });
}

/* ==========================================================================
   FUNÇÕES DE USUÁRIOS - GET, POST, PUT, DELETE
   ========================================================================== */

async function buscarUsuarios() {
    return await requestApi('/api/Usuario');
}

async function criarUsuario(usuario) {
    return await requestApi('/api/Usuario', {
        method: 'POST',
        body: usuario
    });
}

async function atualizarUsuario(email, usuario) {
    const query = encodeURIComponent(email);
    return await requestApi(`/api/Usuario?email=${query}`, {
        method: 'PUT',
        body: usuario
    });
}

async function excluirUsuario(email) {
    const encodedEmail = encodeURIComponent(email);
    return await requestApi(`/api/Usuario/${encodedEmail}`, {
        method: 'DELETE'
    });
}
