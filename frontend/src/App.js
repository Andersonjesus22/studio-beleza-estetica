import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const CATEGORIAS_SALAO = [
  'Cabelo',
  'Unhas',
  'Estética Facial',
  'Estética Corporal',
  'Maquiagem',
  'Barbearia'
];

const MESES_ANO = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function App() {
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [telaInicial, setTelaInicial] = useState('login');

  const [loginForm, setLoginForm] = useState({ email: '', senha: '' });
  const [cadastroForm, setCadastroForm] = useState({
    nome: '',
    email: '',
    senha: '',
    nivel_acesso: 'Cliente',
    comunidade: ''
  });
  const [recuperarForm, setRecuperarForm] = useState({
    email: '',
    comunidade: '',
    nova_senha: ''
  });
  const [mensagemAuth, setMensagemAuth] = useState({ tipo: '', texto: '' });

  const [users, setUsers] = useState([]);
  const [filtroUsuario, setFiltroUsuario] = useState({ nome: '', nivel_acesso: '', comunidade: '' });
  const [mensagemUsuario, setMensagemUsuario] = useState({ tipo: '', texto: '' });
  const [buscaAtiva, setBuscaAtiva] = useState(false);

  const [units, setUnits] = useState([]);
  const [mostrarGerenciarUnidades, setMostrarGerenciarUnidades] = useState(false);
  const [novaUnidadeNome, setNovaUnidadeNome] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [mostrarGerenciarCatalogo, setMostrarGerenciarCatalogo] = useState(false);
  const [novoItemCatalogo, setNovoItemCatalogo] = useState({
    categoria: 'Cabelo',
    nome: '',
    valor: '',
    duracao: '60'
  });

  const [logs, setLogs] = useState([]);
  const [mostrarLogs, setMostrarLogs] = useState(false);
  const [banners, setBanners] = useState([]);
  const [bannerAtualIdx, setBannerAtualIdx] = useState(0);
  const [mostrarGerenciarBanners, setMostrarGerenciarBanners] = useState(false);
  const [legendaBanner, setLegendaBanner] = useState('');

  const [mostrarAnalytics, setMostrarAnalytics] = useState(false);
  const [dataReferenciaAnual, setDataReferenciaAnual] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [projects, setProjects] = useState([]);
  const [newProject, setNewProject] = useState({
    comunidade: '',
    categoria: 'Cabelo',
    name: '',
    data: '',
    horario: '',
    valor: '',
    description: ''
  });
  const [editingProject, setEditingProject] = useState(null);
  const [mensagemProjeto, setMensagemProjeto] = useState({ tipo: '', texto: '' });

  const [filtroProjeto, setFiltroProjeto] = useState({
    busca: '',
    categoria: 'Todas',
    ordenacao: 'data_recente'
  });

  const [projetoSelecionado, setProjetoSelecionado] = useState(null);
  const [detalhesForm, setDetalhesForm] = useState({ tarefas_realizadas: '', comentarios: '' });
  const [mensagemDetalhes, setMensagemDetalhes] = useState({ tipo: '', texto: '' });

  const [notificacoes, setNotificacoes] = useState([]);
  const [mostrarCentralAvisos, setMostrarCentralAvisos] = useState(false);
  const [promoForm, setPromoForm] = useState({
    tipo: 'promocao',
    titulo: '',
    mensagem: '',
    publico: 'todos',
    clientes_selecionados: []
  });

  const [toasts, setToasts] = useState([]);

  const isGerente = usuarioLogado?.nivel_acesso === 'Gerente de Salão';
  const isGestorSalao =
    usuarioLogado?.nivel_acesso === 'Gerente de Salão' ||
    usuarioLogado?.nivel_acesso === 'Profissional / Esteticista';

  // Auto-limpeza de 2 segundos para mensagens internas
  useEffect(() => {
    if (!mensagemProjeto.texto) return;
    const t = setTimeout(() => setMensagemProjeto({ tipo: '', texto: '' }), 2000);
    return () => clearTimeout(t);
  }, [mensagemProjeto]);

  useEffect(() => {
    if (!mensagemUsuario.texto) return;
    const t = setTimeout(() => setMensagemUsuario({ tipo: '', texto: '' }), 2000);
    return () => clearTimeout(t);
  }, [mensagemUsuario]);

  useEffect(() => {
    if (!mensagemDetalhes.texto) return;
    const t = setTimeout(() => setMensagemDetalhes({ tipo: '', texto: '' }), 2000);
    return () => clearTimeout(t);
  }, [mensagemDetalhes]);
  const dispararToast = useCallback((titulo, texto, tipo = 'sucesso') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, titulo, texto, tipo }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const getAuthHeaders = useCallback(() => {
    if (!usuarioLogado) return {};
    return {
      'X-User-Role': usuarioLogado.nivel_acesso || '',
      'X-User-Community': usuarioLogado.comunidade || '',
      'X-User-Name': usuarioLogado.nome || '',
      'X-User-Email': usuarioLogado.email || '',
      'X-User-Id': usuarioLogado._id || ''
    };
  }, [usuarioLogado]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/users`);
      setUsers(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar usuários:', err);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/projects`);
      setProjects(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar agendamentos:', err);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/notifications`);
      setNotificacoes(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar notificações:', err);
    }
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/catalog`);
      setCatalog(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar catálogo:', err);
    }
  }, []);

  const fetchUnits = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/units`);
      const lista = res.data || [];
      setUnits(lista);
      setNewProject((prev) => ({
        ...prev,
        comunidade: prev.comunidade || (lista.length > 0 ? lista.nome : '')
      }));
    } catch (err) {
      console.error('Erro ao buscar unidades:', err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    if (usuarioLogado?.nivel_acesso !== 'Gerente de Salão') return;
    try {
      const res = await axios.get(`${API_URL}/logs`, {
        headers: { 'X-User-Role': usuarioLogado.nivel_acesso }
      });
      setLogs(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar logs:', err);
    }
  }, [usuarioLogado]);
  const fetchBanners = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/banners`);
      const lista = res.data || [];
      setBanners(lista);
      setBannerAtualIdx((prev) => (lista.length > 0 ? prev % lista.length : 0));
    } catch (err) {
      console.error('Erro ao buscar banners:', err);
    }
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const intervalo = setInterval(() => {
      setBannerAtualIdx((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(intervalo);
  }, [banners]);

  const handleUploadBanner = (e) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (banners.length >= 5) {
      dispararToast('Limite Atingido', 'Remova uma foto antes de enviar outra (máx. 5).', 'aviso');
      e.target.value = '';
      return;
    }

    const leitor = new FileReader();
    leitor.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const maxLargura = 1100;
        const escala = img.width > maxLargura ? maxLargura / img.width : 1;
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const base64Comprimido = canvas.toDataURL('image/jpeg', 0.82);

        try {
          await axios.post(
            `${API_URL}/banners`,
            { imagem: base64Comprimido, legenda: legendaBanner },
            { headers: getAuthHeaders() }
          );
          setLegendaBanner('');
          await fetchBanners();
          await fetchLogs();
          dispararToast('Foto Adicionada', 'Imagem publicada no banner rotativo!', 'sucesso');
        } catch (err) {
          dispararToast('Erro no Upload', err.response?.data?.error || 'Falha ao enviar foto.', 'erro');
        }
      };
      img.src = ev.target.result;
    };
    leitor.readAsDataURL(arquivo);
    e.target.value = '';
  };

  const handleRemoverBanner = async (bannerId) => {
    if (!window.confirm('Remover esta foto do banner rotativo?')) return;
    try {
      await axios.delete(`${API_URL}/banners/${bannerId}`, { headers: getAuthHeaders() });
      await fetchBanners();
      await fetchLogs();
      dispararToast('Foto Removida', 'Imagem removida do banner.', 'aviso');
    } catch (err) {
      dispararToast('Erro', err.response?.data?.error || 'Falha ao remover foto.', 'erro');
    }
  };

  useEffect(() => {
    if (usuarioLogado) {
      fetchUsers();
      fetchProjects();
      fetchNotifications();
      fetchCatalog();
      fetchUnits();
      fetchBanners();
      if (usuarioLogado.nivel_acesso === 'Gerente de Salão') {
        fetchLogs();
      }
    }
  }, [usuarioLogado, fetchUsers, fetchProjects, fetchNotifications, fetchCatalog, fetchUnits, fetchLogs]);

  const handleAdicionarUnidade = async (e) => {
    e.preventDefault();
    if (!novaUnidadeNome.trim()) return;
    try {
      await axios.post(`${API_URL}/units`, { nome: novaUnidadeNome }, { headers: getAuthHeaders() });
      setNovaUnidadeNome('');
      await fetchUnits();
      await fetchLogs();
      dispararToast('Unidade Cadastrada', 'Nova filial disponível para agendamento!', 'sucesso');
    } catch (err) {
      dispararToast('Erro na Unidade', err.response?.data?.error || 'Falha ao cadastrar unidade.', 'erro');
    }
  };

  const handleRemoverUnidade = async (unitId) => {
    if (!window.confirm('Deseja remover esta Unidade / Filial?')) return;
    try {
      await axios.delete(`${API_URL}/units/${unitId}`, { headers: getAuthHeaders() });
      await fetchUnits();
      await fetchLogs();
      dispararToast('Unidade Removida', 'Filial removida com sucesso.', 'aviso');
    } catch (err) {
      dispararToast('Erro ao Remover', err.response?.data?.error || 'Falha ao remover unidade.', 'erro');
    }
  };

  const handleAdicionarCatalogo = async (e) => {
    e.preventDefault();
    if (!novoItemCatalogo.nome.trim() || Number(novoItemCatalogo.valor) <= 0) return;
    try {
      await axios.post(`${API_URL}/catalog`, novoItemCatalogo, { headers: getAuthHeaders() });
      setNovoItemCatalogo({ ...novoItemCatalogo, nome: '', valor: '', duracao: '60' });
      await fetchCatalog();
      await fetchLogs();
      dispararToast('Catálogo Atualizado', 'Procedimento, preço e duração salvos!', 'sucesso');
    } catch (err) {
      dispararToast('Erro no Catálogo', err.response?.data?.error || 'Falha ao salvar item.', 'erro');
    }
  };

  const handleRemoverCatalogo = async (itemId) => {
    if (!window.confirm('Deseja remover este procedimento do catálogo?')) return;
    try {
      await axios.delete(`${API_URL}/catalog/${itemId}`, { headers: getAuthHeaders() });
      await fetchCatalog();
      await fetchLogs();
      dispararToast('Catálogo Atualizado', 'Procedimento removido do catálogo.', 'aviso');
    } catch (err) {
      dispararToast('Erro ao Remover', err.response?.data?.error || 'Falha ao remover item.', 'erro');
    }
  };

  const handleLimparLogs = async () => {
    if (!window.confirm('Deseja apagar manualmente todo o histórico de logs?')) return;
    try {
      const res = await axios.delete(`${API_URL}/logs`, { headers: getAuthHeaders() });
      await fetchLogs();
      dispararToast('Logs Limpos', res.data.message, 'aviso');
    } catch (err) {
      dispararToast('Erro', err.response?.data?.error || 'Falha ao limpar logs.', 'erro');
    }
  };

  const handleLimparNotificacoes = async () => {
    if (!window.confirm('Deseja apagar manualmente todo o histórico de promoções e avisos?')) return;
    try {
      const res = await axios.delete(`${API_URL}/notifications`, { headers: getAuthHeaders() });
      await fetchNotifications();
      await fetchLogs();
      dispararToast('Central Limpa', res.data.message, 'aviso');
    } catch (err) {
      dispararToast('Erro', err.response?.data?.error || 'Falha ao limpar avisos.', 'erro');
    }
  };
  const handleExportarLogsPDF = () => {
    if (!isGerente || logs.length === 0) {
      dispararToast('Sem Logs', 'Não há registros de log para exportar.', 'aviso');
      return;
    }
    const janela = window.open('', '_blank', 'width=900,height=650');
    if (!janela) return;
    const linhasHtml = logs
      .map(
        (l) => `
        <tr>
          <td style="padding:7px;border:1px solid #cbd5e1;">${l.data_hora || ''}</td>
          <td style="padding:7px;border:1px solid #cbd5e1;font-weight:bold;">${l.usuario || ''}</td>
          <td style="padding:7px;border:1px solid #cbd5e1;">${l.perfil || ''}</td>
          <td style="padding:7px;border:1px solid #cbd5e1;">${l.acao || ''}</td>
          <td style="padding:7px;border:1px solid #cbd5e1;">${l.detalhes || ''}</td>
        </tr>`
      )
      .join('');

    janela.document.write(`
      <html>
        <head>
          <title>Relatório de Logs - Studio Beleza & Estética</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
            h2 { color: #880e4f; margin-bottom: 4px; }
            p.meta { font-size: 13px; color: #475569; margin-top: 0; margin-bottom: 18px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { background: #f1f5f9; text-align: left; padding: 8px; border: 1px solid #cbd5e1; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <h2>Studio Beleza &amp; Estética — Log de Auditoria do Sistema</h2>
          <p class="meta">Emitido por: <strong>${usuarioLogado.nome}</strong> (${usuarioLogado.nivel_acesso}) • Data: ${new Date().toLocaleString('pt-BR')} • Retenção automática: 60 dias • Total: ${logs.length} registros</p>
          <button onclick="window.print()" style="padding:8px 14px;background:#880e4f;color:#fff;border:none;border-radius:4px;cursor:pointer;margin-bottom:14px;">Salvar / Imprimir PDF</button>
          <table>
            <thead>
              <tr>
                <th>Data/Hora</th>
                <th>Usuário</th>
                <th>Perfil</th>
                <th>Ação</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>${linhasHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    janela.document.close();
    janela.focus();
    setTimeout(() => janela.print(), 300);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/auth/login`, loginForm);
      setUsuarioLogado(res.data.user);
      setLoginForm({ email: '', senha: '' });
      setMensagemAuth({ tipo: '', texto: '' });
      dispararToast('Bem-vindo(a)!', `Sessão iniciada como ${res.data.user.nome}.`, 'sucesso');
    } catch (err) {
      setMensagemAuth({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao conectar ao servidor.' });
      setLoginForm({ email: '', senha: '' });
      setTimeout(() => setMensagemAuth({ tipo: '', texto: '' }), 2000);
    }
  };

  const handleCadastro = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/auth/register`, cadastroForm);
      setMensagemAuth({ tipo: 'sucesso', texto: 'Cadastro realizado com sucesso! Faça login para acessar.' });
      setCadastroForm({ nome: '', email: '', senha: '', nivel_acesso: 'Cliente', comunidade: '' });
      setTimeout(() => {
        setMensagemAuth({ tipo: '', texto: '' });
        setTelaInicial('login');
      }, 2000);
    } catch (err) {
      setMensagemAuth({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao cadastrar usuário.' });
      setCadastroForm({ nome: '', email: '', senha: '', nivel_acesso: 'Cliente', comunidade: '' });
      setTimeout(() => setMensagemAuth({ tipo: '', texto: '' }), 2000);
    }
  };

  const handleRecuperarSenha = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/auth/recover`, recuperarForm);
      setMensagemAuth({ tipo: 'sucesso', texto: res.data.message });
      setRecuperarForm({ email: '', comunidade: '', nova_senha: '' });
      setTimeout(() => {
        setMensagemAuth({ tipo: '', texto: '' });
        setTelaInicial('login');
      }, 2000);
    } catch (err) {
      setMensagemAuth({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao redefinir senha.' });
      setRecuperarForm({ email: '', comunidade: '', nova_senha: '' });
      setTimeout(() => setMensagemAuth({ tipo: '', texto: '' }), 2000);
    }
  };

  const handleLogout = () => {
    setUsuarioLogado(null);
    setBuscaAtiva(false);
    setProjetoSelecionado(null);
    setMostrarCentralAvisos(false);
    setMostrarLogs(false);
    setMostrarAnalytics(false);
    setMostrarGerenciarCatalogo(false);
    setMostrarGerenciarUnidades(false);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário?')) return;
    try {
      const res = await axios.delete(`${API_URL}/users/${userId}`, { headers: getAuthHeaders() });
      setMensagemUsuario({ tipo: 'sucesso', texto: res.data.message });
      fetchUsers();
      fetchLogs();
      dispararToast('Usuário Removido', res.data.message, 'aviso');
    } catch (err) {
      setMensagemUsuario({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao excluir usuário.' });
    }
  };
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'categoria') {
      setNewProject({ ...newProject, categoria: value, name: '', valor: '' });
      return;
    }
    if (name === 'name') {
      const encontrado = catalog.find(
        (item) => item.categoria === newProject.categoria && item.nome === value
      );
      setNewProject({
        ...newProject,
        name: value,
        valor: encontrado ? Number(encontrado.valor || 0).toFixed(2) : ''
      });
      return;
    }
    setNewProject({ ...newProject, [name]: value });
  };

  const limparFormularioAgendamento = () => {
    setEditingProject(null);
    setNewProject({
      comunidade: units.length > 0 ? units.nome : '',
      categoria: 'Cabelo',
      name: '',
      data: '',
      horario: '',
      valor: '',
      description: ''
    });
  };

  const handleAddProject = async () => {
    if (!newProject.comunidade || !newProject.name.trim() || !newProject.data || !newProject.horario) {
      setMensagemProjeto({ tipo: 'erro', texto: 'Selecione Unidade, Categoria, Procedimento, Data e Horário.' });
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/projects`, newProject, { headers: getAuthHeaders() });
      setMensagemProjeto({ tipo: 'sucesso', texto: `Atendimento "${res.data.name}" agendado com sucesso!` });
      limparFormularioAgendamento();
      fetchProjects();
      fetchNotifications();
      fetchLogs();
      dispararToast('Agendamento Confirmado', `${res.data.name} em ${res.data.data} às ${res.data.horario}.`, 'sucesso');
    } catch (err) {
      const msg = err.response?.data?.error || 'Erro ao criar agendamento.';
      setMensagemProjeto({ tipo: 'erro', texto: msg });
      dispararToast('Conflito de Horário', msg, 'erro');
    }
  };

  const handleEditProject = (project) => {
    setEditingProject(project._id);
    setNewProject({
      comunidade: project.comunidade || '',
      categoria: project.categoria || 'Cabelo',
      name: project.name || '',
      data: project.data || '',
      horario: project.horario || '',
      valor: project.valor || '',
      description: project.description || '',
      status: project.status || 'Ativo'
    });
    setMensagemProjeto({ tipo: '', texto: '' });
  };

  const handleUpdateProject = async () => {
    if (!editingProject) return;
    try {
      await axios.put(`${API_URL}/projects/${editingProject}`, newProject, { headers: getAuthHeaders() });
      setMensagemProjeto({ tipo: 'sucesso', texto: 'Agendamento atualizado com sucesso!' });
      limparFormularioAgendamento();
      fetchProjects();
      fetchLogs();
      dispararToast('Agenda Atualizada', 'Alterações salvas com sucesso.', 'sucesso');
    } catch (err) {
      setMensagemProjeto({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao atualizar agendamento.' });
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Confirma o cancelamento/exclusão deste agendamento?')) return;
    try {
      const res = await axios.delete(`${API_URL}/projects/${id}`, { headers: getAuthHeaders() });
      if (projetoSelecionado && projetoSelecionado._id === id) setProjetoSelecionado(null);
      setMensagemProjeto({ tipo: 'sucesso', texto: res.data.message });
      fetchProjects();
      fetchNotifications();
      fetchLogs();
      dispararToast('Agendamento Cancelado', res.data.message, 'aviso');
    } catch (err) {
      setMensagemProjeto({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao cancelar agendamento.' });
    }
  };

  const handleAbrirDetalhes = (project) => {
    setProjetoSelecionado(project);
    setDetalhesForm({
      tarefas_realizadas: project.tarefas_realizadas || '',
      comentarios: project.comentarios || ''
    });
    setMensagemDetalhes({ tipo: '', texto: '' });
  };

  const handleSalvarDetalhes = async () => {
    if (!projetoSelecionado) return;
    try {
      await axios.put(
        `${API_URL}/projects/${projetoSelecionado._id}`,
        { ...projetoSelecionado, ...detalhesForm },
        { headers: getAuthHeaders() }
      );
      setMensagemDetalhes({ tipo: 'sucesso', texto: 'Ficha técnica e anamnese atualizadas!' });
      fetchProjects();
      fetchLogs();
      dispararToast('Ficha Atualizada', 'Informações clínicas salvas.', 'sucesso');
    } catch (err) {
      setMensagemDetalhes({ tipo: 'erro', texto: err.response?.data?.error || 'Erro ao salvar ficha.' });
    }
  };

  const toggleClienteSelecionado = (emailCliente) => {
    setPromoForm((prev) => {
      const existe = prev.clientes_selecionados.includes(emailCliente);
      return {
        ...prev,
        clientes_selecionados: existe
          ? prev.clientes_selecionados.filter((e) => e !== emailCliente)
          : [...prev.clientes_selecionados, emailCliente]
      };
    });
  };

  const handleEnviarComunicado = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/notifications/promo`, promoForm, { headers: getAuthHeaders() });
      setPromoForm({ tipo: 'promocao', titulo: '', mensagem: '', publico: 'todos', clientes_selecionados: [] });
      fetchNotifications();
      fetchLogs();
      dispararToast('Promoção / Aviso Enviado', res.data.message, 'sucesso');
    } catch (err) {
      dispararToast('Erro no Envio', err.response?.data?.error || 'Falha ao disparar comunicado.', 'erro');
    }
  };
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const isMeuAgendamento = (p) => {
    if (!usuarioLogado) return false;
    const mesmoEmail =
      p.autor_email &&
      usuarioLogado.email &&
      p.autor_email.toLowerCase() === usuarioLogado.email.toLowerCase();
    const mesmoNome =
      p.autor_nome &&
      usuarioLogado.nome &&
      p.autor_nome.toLowerCase() === usuarioLogado.nome.toLowerCase();
    return Boolean(mesmoEmail || mesmoNome);
  };

  const usuariosFiltrados = users.filter((u) => {
    if (usuarioLogado?.nivel_acesso === 'Cliente' && u.nivel_acesso === 'Cliente') return false;
    const matchNome =
      !filtroUsuario.nome ||
      u.nome.toLowerCase().includes(filtroUsuario.nome.toLowerCase()) ||
      u.email.toLowerCase().includes(filtroUsuario.nome.toLowerCase());
    const matchPerfil = !filtroUsuario.nivel_acesso || u.nivel_acesso === filtroUsuario.nivel_acesso;
    const matchUnidade =
      !filtroUsuario.comunidade ||
      (u.comunidade || '').toLowerCase().includes(filtroUsuario.comunidade.toLowerCase());
    return matchNome && matchPerfil && matchUnidade;
  });

  const clientesCadastrados = users.filter((u) => u.nivel_acesso === 'Cliente');

  const projetosAtivos = projects.filter((p) => (p.status || 'Ativo') === 'Ativo');

  const projetosFiltradosEOrdenados = projetosAtivos
    .filter((p) => {
      const matchCat = filtroProjeto.categoria === 'Todas' || p.categoria === filtroProjeto.categoria;
      const termo = filtroProjeto.busca.toLowerCase();
      const matchBusca =
        !termo ||
        (p.name || '').toLowerCase().includes(termo) ||
        (p.comunidade || '').toLowerCase().includes(termo) ||
        (p.categoria || '').toLowerCase().includes(termo) ||
        (p.description || '').toLowerCase().includes(termo);
      return matchCat && matchBusca;
    })
    .sort((a, b) => {
      if (filtroProjeto.ordenacao === 'relevancia') {
        const minhaUnidade = (usuarioLogado?.comunidade || '').toLowerCase();
        const aLocal = (a.comunidade || '').toLowerCase() === minhaUnidade ? 1 : 0;
        const bLocal = (b.comunidade || '').toLowerCase() === minhaUnidade ? 1 : 0;
        if (bLocal !== aLocal) return bLocal - aLocal;
      }
      if (filtroProjeto.ordenacao === 'valor_maior') return Number(b.valor || 0) - Number(a.valor || 0);
      if (filtroProjeto.ordenacao === 'valor_menor') return Number(a.valor || 0) - Number(b.valor || 0);
      if (filtroProjeto.ordenacao === 'nome_asc') return (a.name || '').localeCompare(b.name || '');
      if (filtroProjeto.ordenacao === 'nome_desc') return (b.name || '').localeCompare(a.name || '');
      return `${a.data || ''} ${a.horario || ''}`.localeCompare(`${b.data || ''} ${b.horario || ''}`);
    });

  const faturamentoPrevisto = projetosFiltradosEOrdenados.reduce(
    (acc, p) => acc + Number(p.valor || 0),
    0
  );

  const totalMeusAgendamentosAtivos = projetosAtivos
    .filter((p) => isMeuAgendamento(p))
    .reduce((acc, p) => acc + Number(p.valor || 0), 0);

  const procedimentosDaCategoriaAtual = catalog.filter(
    (item) => item.categoria === newProject.categoria
  );

  // Métricas Dinâmicas para Gráficos e Tabela Anual (Gerente)
    const [modoFiltroGrafico, setModoFiltroGrafico] = useState('ano');

  // Métricas Dinâmicas para Gráficos e Tabela Anual (Gerente)
  const dataSelecionada = dataReferenciaAnual || new Date().toISOString().slice(0, 10);
  const anoSelecionado = dataSelecionada.slice(0, 4);
  const mesSelecionado = dataSelecionada.slice(0, 7);

  const projetosFiltradosGrafico = projects.filter((p) => {
    const d = p.data || '';
    if (modoFiltroGrafico === 'dia') return d === dataSelecionada;
    if (modoFiltroGrafico === 'mes') return d.startsWith(mesSelecionado);
    return d.startsWith(anoSelecionado);
  });

  const metricasPorCategoria = CATEGORIAS_SALAO.map((cat) => {
    const itensCat = projetosFiltradosGrafico.filter((p) => p.categoria === cat);
    const totalRecebido = itensCat
      .filter((p) => p.status === 'Encerrado')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    const totalPrevisto = itensCat
      .filter((p) => p.status === 'Ativo')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    return {
      categoria: cat,
      qtd: itensCat.length,
      recebido: totalRecebido,
      previsto: totalPrevisto,
      total: totalRecebido + totalPrevisto
    };
  });

  const maxValorCategoria = Math.max(...metricasPorCategoria.map((m) => m.total), 1);


  const faturamentoMensalAnual = MESES_ANO.map((nomeMes, idx) => {
    const mesStr = String(idx + 1).padStart(2, '0');
    const prefixo = `${anoSelecionado}-${mesStr}`;
    const doMes = projects.filter((p) => (p.data || '').startsWith(prefixo));
    const faturado = doMes
      .filter((p) => p.status === 'Encerrado')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    const previsto = doMes
      .filter((p) => p.status === 'Ativo')
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    return {
      mes: nomeMes,
      qtd: doMes.length,
      faturado,
      previsto,
      total: faturado + previsto
    };
  });

  const totalAnualFaturado = faturamentoMensalAnual.reduce((acc, m) => acc + m.faturado, 0);
  const totalAnualPrevisto = faturamentoMensalAnual.reduce((acc, m) => acc + m.previsto, 0);

  const renderToasts = () => (
    <div style={{ position: 'fixed', top: '18px', right: '18px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '340px' }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            backgroundColor: t.tipo === 'erro' ? '#fff5f5' : t.tipo === 'aviso' ? '#fffbeb' : '#f0fdf4',
            borderLeft: `5px solid ${t.tipo === 'erro' ? '#dc3545' : t.tipo === 'aviso' ? '#f59e0b' : '#28a745'}`,
            border: '1px solid #e2e8f0',
            borderLeftWidth: '5px',
            borderRadius: '6px',
            padding: '12px 14px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            color: '#1e293b'
          }}
        >
          <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '3px' }}>{t.titulo}</div>
          <div style={{ fontSize: '13px' }}>{t.texto}</div>
        </div>
      ))}
    </div>
  );
  if (!usuarioLogado) {
    return (
      <div style={{ maxWidth: '460px', margin: '45px auto', padding: '26px', border: '1px solid #e0e0e0', borderRadius: '10px', backgroundColor: '#fff', fontFamily: 'Arial, sans-serif', boxShadow: '0 4px 14px rgba(0,0,0,0.06)' }}>
        {renderToasts()}
        <h2 style={{ textAlign: 'center', marginTop: 0, color: '#880e4f' }}>Studio Beleza &amp; Estética</h2>
        <p style={{ textAlign: 'center', color: '#666', fontSize: '14px', marginTop: '-8px', marginBottom: '18px' }}>
          Agendamento de Serviços, Estética e Bem-Estar
        </p>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          <button
            type="button"
            onClick={() => { setTelaInicial('login'); setMensagemAuth({ tipo: '', texto: '' }); }}
            style={{ flex: 1, padding: '8px', cursor: 'pointer', backgroundColor: telaInicial === 'login' ? '#880e4f' : '#f1f1f1', color: telaInicial === 'login' ? '#fff' : '#333', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setTelaInicial('cadastro'); setMensagemAuth({ tipo: '', texto: '' }); }}
            style={{ flex: 1, padding: '8px', cursor: 'pointer', backgroundColor: telaInicial === 'cadastro' ? '#880e4f' : '#f1f1f1', color: telaInicial === 'cadastro' ? '#fff' : '#333', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}
          >
            Criar Conta
          </button>
          <button
            type="button"
            onClick={() => { setTelaInicial('recuperar'); setMensagemAuth({ tipo: '', texto: '' }); }}
            style={{ flex: 1, padding: '8px', cursor: 'pointer', backgroundColor: telaInicial === 'recuperar' ? '#880e4f' : '#f1f1f1', color: telaInicial === 'recuperar' ? '#fff' : '#333', border: 'none', borderRadius: '5px', fontWeight: 'bold' }}
          >
            Esqueci a Senha
          </button>
        </div>

        {mensagemAuth.texto && (
          <div style={{ padding: '10px', marginBottom: '15px', borderRadius: '5px', backgroundColor: mensagemAuth.tipo === 'erro' ? '#f8d7da' : '#d4edda', color: mensagemAuth.tipo === 'erro' ? '#721c24' : '#155724', fontSize: '14px' }}>
            {mensagemAuth.texto}
          </div>
        )}

        {telaInicial === 'login' && (
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '12px' }}>
              <label>E-mail:</label><br />
              <input type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label>Senha:</label><br />
              <input type="password" value={loginForm.senha} onChange={(e) => setLoginForm({ ...loginForm, senha: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#880e4f', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
              Acessar Sistema
            </button>
          </form>
        )}

        {telaInicial === 'cadastro' && (
          <form onSubmit={handleCadastro}>
            <div style={{ marginBottom: '10px' }}>
              <label>Nome Completo:</label><br />
              <input type="text" value={cadastroForm.nome} onChange={(e) => setCadastroForm({ ...cadastroForm, nome: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label>E-mail:</label><br />
              <input type="email" value={cadastroForm.email} onChange={(e) => setCadastroForm({ ...cadastroForm, email: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label>Senha (mín. 4 caracteres):</label><br />
              <input type="password" value={cadastroForm.senha} onChange={(e) => setCadastroForm({ ...cadastroForm, senha: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label>Perfil de Acesso:</label><br />
              <select value={cadastroForm.nivel_acesso} onChange={(e) => setCadastroForm({ ...cadastroForm, nivel_acesso: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }}>
                <option value="Cliente">Cliente</option>
                <option value="Profissional / Esteticista">Profissional / Esteticista</option>
                <option value="Gerente de Salão">Gerente de Salão</option>
              </select>
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label>Unidade / Filial:</label><br />
              <input type="text" placeholder="Ex: Unidade Centro..." value={cadastroForm.comunidade} onChange={(e) => setCadastroForm({ ...cadastroForm, comunidade: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#28a745', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
              Cadastrar Usuário
            </button>
          </form>
        )}

        {telaInicial === 'recuperar' && (
          <form onSubmit={handleRecuperarSenha}>
            <div style={{ marginBottom: '10px' }}>
              <label>E-mail Cadastrado:</label><br />
              <input type="email" value={recuperarForm.email} onChange={(e) => setRecuperarForm({ ...recuperarForm, email: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '10px' }}>
              <label>Confirme sua Unidade / Filial Cadastrada:</label><br />
              <input type="text" value={recuperarForm.comunidade} onChange={(e) => setRecuperarForm({ ...recuperarForm, comunidade: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label>Nova Senha (mín. 4 caracteres):</label><br />
              <input type="password" value={recuperarForm.nova_senha} onChange={(e) => setRecuperarForm({ ...recuperarForm, nova_senha: e.target.value })} required style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }} />
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
              Redefinir Senha
            </button>
          </form>
        )}
      </div>
    );
  }
  return (
    <div style={{ maxWidth: '1100px', margin: '25px auto', padding: '0 18px', fontFamily: 'Arial, sans-serif', color: '#222' }}>
      {renderToasts()}

      {/* CABEÇALHO E NAVEGAÇÃO */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '16px 20px', backgroundColor: '#fdf2f8', borderRadius: '8px', border: '1px solid #f5d0fe', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#880e4f' }}>Studio Beleza &amp; Estética</h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '14px' }}>
            Logado como <strong>{usuarioLogado.nome}</strong> | Perfil: <strong>{usuarioLogado.nivel_acesso}</strong> | Unidade: <strong>{usuarioLogado.comunidade}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button onClick={() => scrollToSection('projectList')} style={{ padding: '7px 12px', backgroundColor: '#880e4f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            Agenda Ativa
          </button>
          <button onClick={() => scrollToSection('newProjectForm')} style={{ padding: '7px 12px', backgroundColor: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            Novo Agendamento
          </button>
          <button onClick={() => scrollToSection('userSearch')} style={{ padding: '7px 12px', backgroundColor: '#17a2b8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            Consultar Usuários
          </button>
          <button
            onClick={() => setMostrarCentralAvisos((prev) => !prev)}
            style={{ padding: '7px 12px', backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
          >
            Promoções e Avisos ({notificacoes.length})
          </button>
          {isGerente && (
            <>
              <button
                onClick={() => setMostrarAnalytics((prev) => !prev)}
                style={{ padding: '7px 12px', backgroundColor: '#0f766e', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
              >
                Gráficos &amp; Faturamento
              </button>
              <button
                onClick={() => { setMostrarLogs((prev) => !prev); fetchLogs(); }}
                style={{ padding: '7px 12px', backgroundColor: '#334155', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
              >
                Logs ({logs.length})
              </button>
              <button
                onClick={() => setMostrarGerenciarBanners((prev) => !prev)}
                style={{ padding: '7px 12px', backgroundColor: '#9d174d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
              >
                Banner ({banners.length}/5)
              </button>
            </>
          )}
          <button onClick={handleLogout} style={{ padding: '7px 12px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            Sair
          </button>
        </div>
      </header>

      {/* CARROSSEL ROTATIVO AUTOMÁTICO (LOGO ABAIXO DO CABEÇALHO) */}
      {banners.length > 0 && (
        <section style={{ position: 'relative', width: '100%', height: '240px', borderRadius: '10px', overflow: 'hidden', marginBottom: '20px', border: '1px solid #f5d0fe', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', backgroundColor: '#1e1b4b' }}>
          <img
            src={banners[bannerAtualIdx]?.imagem}
            alt={banners[bannerAtualIdx]?.legenda || 'Destaque Studio Beleza'}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'opacity 0.5s ease-in-out' }}
          />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.75))', color: '#fff', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>
              {banners[bannerAtualIdx]?.legenda || 'Studio Beleza & Estética'}
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {banners.map((b, i) => (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => setBannerAtualIdx(i)}
                  style={{
                    width: '11px',
                    height: '11px',
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: i === bannerAtualIdx ? '#f472b6' : 'rgba(255,255,255,0.55)'
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GERENCIADOR DE FOTOS DO BANNER (EXCLUSIVO GERENTE — ATÉ 5 FOTOS) */}
      {isGerente && mostrarGerenciarBanners && (
        <section style={{ backgroundColor: '#fdf2f8', padding: '16px', borderRadius: '8px', border: '1px solid #f9a8d4', marginBottom: '20px' }}>
          <h3 style={{ marginTop: 0, color: '#880e4f' }}>Gerenciar Fotos do Banner Rotativo ({banners.length}/5)</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '12px' }}>
            <input
              type="text"
              placeholder="Legenda opcional da foto (Ex: Promoção de Hidratação)..."
              value={legendaBanner}
              onChange={(e) => setLegendaBanner(e.target.value)}
              style={{ padding: '7px', flex: '1 1 250px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
            />
            <label style={{ padding: '7px 14px', backgroundColor: banners.length >= 5 ? '#94a3b8' : '#880e4f', color: '#fff', borderRadius: '4px', cursor: banners.length >= 5 ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
              + Escolher Foto ({5 - banners.length} vaga(s))
              <input
                type="file"
                accept="image/*"
                disabled={banners.length >= 5}
                onChange={handleUploadBanner}
                style={{ display: 'none' }}
              />
            </label>
          </div>
          {banners.length > 0 && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {banners.map((b, idx) => (
                <div key={b._id} style={{ position: 'relative', width: '140px', height: '85px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                  <img src={b.imagem} alt={`Slide ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button
                    type="button"
                    onClick={() => handleRemoverBanner(b._id)}
                    title="Remover foto"
                    style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* GRÁFICOS DINÂMICOS & TABELA DE FATURAMENTO ANUAL (EXCLUSIVO GERENTE) */}
      {isGerente && mostrarAnalytics && (
        <section style={{ backgroundColor: '#f0fdfa', padding: '18px', borderRadius: '8px', border: '1px solid #5eead4', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <h3 style={{ margin: 0, color: '#115e59' }}>Painel Gerencial: Gráficos Dinâmicos &amp; Faturamento Anual</h3>
              <p style={{ margin: '3px 0 0 0', fontSize: '13px', color: '#0f766e' }}>
                Métricas calculadas automaticamente com base nos serviços prestados e valores recebidos/agendados.
              </p>
            </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', backgroundColor: '#fff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #99f6e4' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#115e59' }}>Período do Gráfico:</label>
              <select
                value={modoFiltroGrafico}
                onChange={(e) => setModoFiltroGrafico(e.target.value)}
                style={{ padding: '5px', borderRadius: '4px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: '#0f766e' }}
              >
                <option value="dia">Dia Selecionado ({dataSelecionada.split('-').reverse().join('/')})</option>
                <option value="mes">Mês Selecionado ({mesSelecionado.split('-').reverse().join('/')})</option>
                <option value="ano">Ano Inteiro ({anoSelecionado})</option>
              </select>
              <input
                type="date"
                value={dataReferenciaAnual}
                onChange={(e) => setDataReferenciaAnual(e.target.value)}
                style={{ padding: '5px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          {/* GRÁFICO DINÂMICO DE BARRAS POR CATEGORIA */}
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #ccfbf1', marginBottom: '16px' }}>
            <h4 style={{ marginTop: 0, marginBottom: '10px', color: '#134e4a' }}>Desempenho por Categoria (Faturado vs. Agendado)</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {metricasPorCategoria.map((m) => {
                const pctRecebido = Math.round((m.recebido / maxValorCategoria) * 100);
                const pctPrevisto = Math.round((m.previsto / maxValorCategoria) * 100);
                return (
                  <div key={m.categoria}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '3px' }}>
                      <span><strong>{m.categoria}</strong> ({m.qtd} serviço(s))</span>
                      <span>
                        Recebido: <strong style={{ color: '#15803d' }}>R$ {m.recebido.toFixed(2).replace('.', ',')}</strong> | Previsto: <strong style={{ color: '#0369a1' }}>R$ {m.previsto.toFixed(2).replace('.', ',')}</strong>
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '14px', backgroundColor: '#e2e8f0', borderRadius: '7px', overflow: 'hidden', display: 'flex' }}>
                      <div style={{ width: `${pctRecebido}%`, backgroundColor: '#16a34a', transition: 'width 0.4s ease' }} title="Recebido (Concluído)" />
                      <div style={{ width: `${pctPrevisto}%`, backgroundColor: '#0284c7', transition: 'width 0.4s ease' }} title="Previsto (Agendado)" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TABELA DE FATURAMENTO ANUAL (JANEIRO A DEZEMBRO) */}
          <div style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #ccfbf1' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
              <h4 style={{ margin: 0, color: '#134e4a' }}>Faturamento Detalhado no Ano de {anoSelecionado}</h4>
              <div style={{ fontSize: '13px' }}>
                Recebido no Ano: <strong style={{ color: '#15803d' }}>R$ {totalAnualFaturado.toFixed(2).replace('.', ',')}</strong> | Previsto: <strong style={{ color: '#0369a1' }}>R$ {totalAnualPrevisto.toFixed(2).replace('.', ',')}</strong>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                    <th style={{ padding: '7px', border: '1px solid #cbd5e1' }}>Mês ({anoSelecionado})</th>
                    <th style={{ padding: '7px', border: '1px solid #cbd5e1' }}>Atendimentos</th>
                    <th style={{ padding: '7px', border: '1px solid #cbd5e1' }}>Valor Recebido (Concluído)</th>
                    <th style={{ padding: '7px', border: '1px solid #cbd5e1' }}>Valor Previsto (Ativo)</th>
                    <th style={{ padding: '7px', border: '1px solid #cbd5e1' }}>Total no Mês</th>
                  </tr>
                </thead>
                <tbody>
                  {faturamentoMensalAnual.map((linha) => (
                    <tr key={linha.mes}>
                      <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', fontWeight: 'bold' }}>{linha.mes}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0' }}>{linha.qtd}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', color: '#15803d', fontWeight: 'bold' }}>R$ {linha.faturado.toFixed(2).replace('.', ',')}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', color: '#0369a1' }}>R$ {linha.previsto.toFixed(2).replace('.', ',')}</td>
                      <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', fontWeight: 'bold' }}>R$ {linha.total.toFixed(2).replace('.', ',')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      {/* CENTRAL DE NOTIFICAÇÕES E PROMOÇÕES (60 DIAS + LIMPEZA MANUAL GERENTE) */}
      {mostrarCentralAvisos && (
        <section style={{ backgroundColor: '#fffbeb', padding: '18px', borderRadius: '8px', border: '1px solid #fcd34d', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div>
              <h3 style={{ margin: 0, color: '#92400e' }}>Central de Promoções, Bônus e Confirmações</h3>
              <span style={{ fontSize: '12px', color: '#b45309' }}>Retenção automática de 60 dias no histórico.</span>
            </div>
            {isGerente && notificacoes.length > 0 && (
              <button
                type="button"
                onClick={handleLimparNotificacoes}
                style={{ padding: '6px 12px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
              >
                Limpar Histórico Manualmente
              </button>
            )}
          </div>

          {isGerente && (
            <form onSubmit={handleEnviarComunicado} style={{ backgroundColor: '#fff', padding: '14px', borderRadius: '6px', border: '1px solid #fde68a', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Tipo:</label><br />
                  <select value={promoForm.tipo} onChange={(e) => setPromoForm({ ...promoForm, tipo: e.target.value })} style={{ padding: '6px' }}>
                    <option value="promocao">Promoção / Bônus Especial</option>
                    <option value="aviso">Aviso / Lembrete</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Destinatários:</label><br />
                  <select
                    value={promoForm.publico}
                    onChange={(e) => setPromoForm({ ...promoForm, publico: e.target.value, clientes_selecionados: [] })}
                    style={{ padding: '6px' }}
                  >
                    <option value="todos">Todos os Clientes</option>
                    <option value="selecionados">Selecionar Clientes Fidedignos (Bônus)</option>
                  </select>
                </div>
                <div style={{ flex: '1 1 240px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Título:</label><br />
                  <input
                    type="text"
                    placeholder="Ex: Bônus de 20% em Estética Facial!"
                    value={promoForm.titulo}
                    onChange={(e) => setPromoForm({ ...promoForm, titulo: e.target.value })}
                    required
                    style={{ width: '100%', boxSizing: 'border-box', padding: '6px' }}
                  />
                </div>
              </div>

              {promoForm.publico === 'selecionados' && (
                <div style={{ backgroundColor: '#fefce8', padding: '10px', borderRadius: '6px', border: '1px solid #fef08a', marginBottom: '10px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#854d0e', marginBottom: '6px' }}>
                    Selecione os Clientes Fidedignos agraciados com o bônus:
                  </div>
                  {clientesCadastrados.length === 0 ? (
                    <span style={{ fontSize: '13px', color: '#666' }}>Nenhum cliente cadastrado no momento.</span>
                  ) : (
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      {clientesCadastrados.map((cli) => {
                        const marcado = promoForm.clientes_selecionados.includes(cli.email);
                        return (
                          <label key={cli._id} style={{ fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#fff', padding: '4px 8px', borderRadius: '4px', border: '1px solid #e5e7eb' }}>
                            <input
                              type="checkbox"
                              checked={marcado}
                              onChange={() => toggleClienteSelecionado(cli.email)}
                            />
                            {cli.nome} ({cli.email})
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div style={{ marginBottom: '10px' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Mensagem / Detalhes do Bônus:</label><br />
                <input
                  type="text"
                  placeholder="Ex: Válido até sexta-feira para clientes fidedignos da unidade..."
                  value={promoForm.mensagem}
                  onChange={(e) => setPromoForm({ ...promoForm, mensagem: e.target.value })}
                  required
                  style={{ width: '100%', boxSizing: 'border-box', padding: '6px' }}
                />
              </div>
              <button type="submit" style={{ padding: '7px 14px', backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                Disparar Notificação &amp; E-mail
              </button>
            </form>
          )}

          {notificacoes.length === 0 ? (
            <p style={{ color: '#666', margin: 0 }}>Nenhuma notificação registrada ainda.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {notificacoes.map((n) => (
                <div key={n._id} style={{ backgroundColor: '#fff', padding: '10px 12px', borderRadius: '5px', borderLeft: '4px solid #d97706', fontSize: '13px' }}>
                  <strong>{n.titulo}</strong> <span style={{ color: '#666' }}>({n.criado_em} • Para: {n.destinatario_email})</span>
                  <div>{n.mensagem}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* LOG DE AUDITORIA (EXCLUSIVO GERENTE — 60 DIAS + LIMPEZA MANUAL + PDF) */}
      {isGerente && mostrarLogs && (
        <section style={{ backgroundColor: '#f1f5f9', padding: '18px', borderRadius: '8px', border: '1px solid #94a3b8', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <div>
              <h3 style={{ margin: 0, color: '#0f172a' }}>Log de Auditoria do Sistema (Exclusivo Gerente)</h3>
              <span style={{ fontSize: '12px', color: '#475569' }}>Retenção automática de 60 dias ou limpeza manual.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={handleExportarLogsPDF} style={{ padding: '5px 10px', backgroundColor: '#880e4f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
                Exportar PDF
              </button>
              <button onClick={handleLimparLogs} style={{ padding: '5px 10px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
                Limpar Logs
              </button>
              <button onClick={fetchLogs} style={{ padding: '5px 10px', backgroundColor: '#334155', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                Atualizar
              </button>
            </div>
          </div>
          {logs.length === 0 ? (
            <p style={{ color: '#64748b', margin: 0 }}>Nenhum evento registrado nos logs ainda.</p>
          ) : (
            <div style={{ maxHeight: '220px', overflowY: 'auto', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
                    <th style={{ padding: '7px', borderBottom: '1px solid #cbd5e1' }}>Data/Hora</th>
                    <th style={{ padding: '7px', borderBottom: '1px solid #cbd5e1' }}>Usuário</th>
                    <th style={{ padding: '7px', borderBottom: '1px solid #cbd5e1' }}>Perfil</th>
                    <th style={{ padding: '7px', borderBottom: '1px solid #cbd5e1' }}>Ação</th>
                    <th style={{ padding: '7px', borderBottom: '1px solid #cbd5e1' }}>Detalhes</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td style={{ padding: '7px', borderBottom: '1px solid #f1f5f9' }}>{l.data_hora}</td>
                      <td style={{ padding: '7px', borderBottom: '1px solid #f1f5f9', fontWeight: 'bold' }}>{l.usuario}</td>
                      <td style={{ padding: '7px', borderBottom: '1px solid #f1f5f9' }}>{l.perfil}</td>
                      <td style={{ padding: '7px', borderBottom: '1px solid #f1f5f9' }}>{l.acao}</td>
                      <td style={{ padding: '7px', borderBottom: '1px solid #f1f5f9' }}>{l.detalhes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {/* CONSULTA DE USUÁRIOS */}
      <section id="userSearch" style={{ backgroundColor: '#fff', padding: '18px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '22px' }}>
        <h3 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '8px', color: '#880e4f' }}>
          CONSULTA DE USUÁRIOS
        </h3>

        {mensagemUsuario.texto && (
          <div style={{ padding: '8px 12px', marginBottom: '12px', borderRadius: '4px', backgroundColor: mensagemUsuario.tipo === 'erro' ? '#f8d7da' : '#d4edda', color: mensagemUsuario.tipo === 'erro' ? '#721c24' : '#155724' }}>
            {mensagemUsuario.texto}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: '13px' }}>Nome ou E-mail:</label><br />
            <input
              type="text"
              value={filtroUsuario.nome}
              onChange={(e) => { setFiltroUsuario({ ...filtroUsuario, nome: e.target.value }); setBuscaAtiva(true); }}
              placeholder={usuarioLogado.nivel_acesso === 'Cliente' ? 'Buscar gerente ou profissional...' : 'Buscar cliente ou profissional...'}
              style={{ padding: '6px', width: '210px' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '13px' }}>Perfil:</label><br />
            <select
              value={filtroUsuario.nivel_acesso}
              onChange={(e) => { setFiltroUsuario({ ...filtroUsuario, nivel_acesso: e.target.value }); setBuscaAtiva(true); }}
              style={{ padding: '6px' }}
            >
              <option value="">Todos os Perfis Permitidos</option>
              {usuarioLogado.nivel_acesso !== 'Cliente' && <option value="Cliente">Cliente</option>}
              <option value="Profissional / Esteticista">Profissional / Esteticista</option>
              <option value="Gerente de Salão">Gerente de Salão</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '13px' }}>Unidade / Filial:</label><br />
            <input
              type="text"
              value={filtroUsuario.comunidade}
              onChange={(e) => { setFiltroUsuario({ ...filtroUsuario, comunidade: e.target.value }); setBuscaAtiva(true); }}
              placeholder="Ex: Unidade Centro"
              style={{ padding: '6px', width: '170px' }}
            />
          </div>
          <button onClick={() => setBuscaAtiva(true)} style={{ padding: '7px 14px', backgroundColor: '#880e4f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Pesquisar
          </button>
          <button
            onClick={() => { setFiltroUsuario({ nome: '', nivel_acesso: '', comunidade: '' }); setBuscaAtiva(false); }}
            style={{ padding: '7px 12px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Ocultar Lista
          </button>
        </div>

        {buscaAtiva && (
          <div style={{ marginTop: '15px' }}>
            <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#555' }}>
              Resultados encontrados: {usuariosFiltrados.length}
            </p>
            {usuariosFiltrados.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Nome</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>E-mail</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Perfil</th>
                    <th style={{ padding: '8px', border: '1px solid #ddd' }}>Unidade</th>
                    {isGerente && <th style={{ padding: '8px', border: '1px solid #ddd' }}>Ação</th>}
                  </tr>
                </thead>
                <tbody>
                  {usuariosFiltrados.map((u) => (
                    <tr key={u._id}>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>{u.nome}</td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>{u.email}</td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>{u.nivel_acesso}</td>
                      <td style={{ padding: '8px', border: '1px solid #ddd' }}>{u.comunidade}</td>
                      {isGerente && (
                        <td style={{ padding: '8px', border: '1px solid #ddd' }}>
                          <button
                            onClick={() => handleDeleteUser(u._id)}
                            disabled={u._id === usuarioLogado._id}
                            style={{ padding: '4px 8px', backgroundColor: u._id === usuarioLogado._id ? '#ccc' : '#dc3545', color: '#fff', border: 'none', borderRadius: '3px', cursor: u._id === usuarioLogado._id ? 'not-allowed' : 'pointer' }}
                          >
                            Excluir
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      {/* FORMULÁRIO DE NOVO AGENDAMENTO (1. UNIDADE -> 2. CATEGORIA -> 3. PROCEDIMENTO) */}
      <section id="newProjectForm" style={{ backgroundColor: '#fff', padding: '18px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #eee', paddingBottom: '8px', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, color: '#880e4f' }}>
            NOVO AGENDAMENTO DE SERVIÇO
          </h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {isGerente && (
              <button
                type="button"
                onClick={() => setMostrarGerenciarUnidades((prev) => !prev)}
                style={{ padding: '6px 12px', backgroundColor: '#0369a1', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
              >
                {mostrarGerenciarUnidades ? 'Fechar Unidades' : 'Gerenciar Unidades (Gerente)'}
              </button>
            )}
            {isGestorSalao && (
              <button
                type="button"
                onClick={() => setMostrarGerenciarCatalogo((prev) => !prev)}
                style={{ padding: '6px 12px', backgroundColor: '#6d28d9', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
              >
                {mostrarGerenciarCatalogo ? 'Fechar Catálogo' : 'Gerenciar Procedimentos & Preços'}
              </button>
            )}
          </div>
        </div>

        {/* GESTÃO DE UNIDADES / FILIAIS (EXCLUSIVO GERENTE) */}
        {isGerente && mostrarGerenciarUnidades && (
          <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', padding: '14px', borderRadius: '6px', marginBottom: '16px' }}>
            <h4 style={{ marginTop: 0, color: '#075985' }}>Unidades / Filiais Cadastradas (Exclusivo Gerente)</h4>
            <form onSubmit={handleAdicionarUnidade} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <input
                type="text"
                placeholder="Ex: Unidade Barra da Tijuca..."
                value={novaUnidadeNome}
                onChange={(e) => setNovaUnidadeNome(e.target.value)}
                required
                style={{ padding: '6px', flex: '1 1 240px' }}
              />
              <button type="submit" style={{ padding: '6px 14px', backgroundColor: '#0369a1', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                + Cadastrar Unidade
              </button>
            </form>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {units.map((u) => (
                <span key={u._id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#fff', border: '1px solid #7dd3fc', padding: '4px 10px', borderRadius: '14px', fontSize: '13px' }}>
                  {u.nome}
                  <button
                    type="button"
                    onClick={() => handleRemoverUnidade(u._id)}
                    style={{ backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', cursor: 'pointer', fontSize: '11px', lineHeight: '16px', padding: 0 }}
                  >
                    x
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        {/* GESTÃO DE CATÁLOGO (GERENTE E PROFISSIONAL / ESTETICISTA) */}
        {isGestorSalao && mostrarGerenciarCatalogo && (
          <div style={{ backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', padding: '14px', borderRadius: '6px', marginBottom: '16px' }}>
            <h4 style={{ marginTop: 0, color: '#5b21b6' }}>Catálogo de Procedimentos, Preços e Duração (Gerente / Técnico)</h4>
            <form onSubmit={handleAdicionarCatalogo} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <select
                value={novoItemCatalogo.categoria}
                onChange={(e) => setNovoItemCatalogo({ ...novoItemCatalogo, categoria: e.target.value })}
                style={{ padding: '6px' }}
              >
                {CATEGORIAS_SALAO.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Nome do procedimento..."
                value={novoItemCatalogo.nome}
                onChange={(e) => setNovoItemCatalogo({ ...novoItemCatalogo, nome: e.target.value })}
                required
                style={{ padding: '6px', flex: '1 1 200px' }}
              />
              <input
                type="number"
                step="0.01"
                min="1"
                placeholder="Valor R$ (Ex: 90.00)"
                value={novoItemCatalogo.valor}
                onChange={(e) => setNovoItemCatalogo({ ...novoItemCatalogo, valor: e.target.value })}
                required
                style={{ padding: '6px', width: '130px' }}
              />
              <select
                value={novoItemCatalogo.duracao}
                onChange={(e) => setNovoItemCatalogo({ ...novoItemCatalogo, duracao: e.target.value })}
                style={{ padding: '6px' }}
                title="Duração estimada do serviço"
              >
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min (1h)</option>
                <option value="90">90 min (1h30)</option>
                <option value="120">120 min (2h)</option>
              </select>
              <button type="submit" style={{ padding: '6px 14px', backgroundColor: '#6d28d9', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                + Salvar no Catálogo
              </button>
            </form>

            <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#4c1d95' }}>
              Itens cadastrados em "{novoItemCatalogo.categoria}":
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {catalog
                .filter((item) => item.categoria === novoItemCatalogo.categoria)
                .map((item) => (
                  <span key={item._id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#fff', border: '1px solid #c4b5fd', padding: '4px 10px', borderRadius: '14px', fontSize: '13px' }}>
                    {item.nome} — R$ {Number(item.valor || 0).toFixed(2).replace('.', ',')} ({item.duracao || 60}m)
                    <button
                      type="button"
                      onClick={() => handleRemoverCatalogo(item._id)}
                      title="Remover procedimento"
                      style={{ backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', cursor: 'pointer', fontSize: '11px', lineHeight: '16px', padding: 0 }}
                    >
                      x
                    </button>
                  </span>
                ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div>
            <label><strong>1. Unidade / Filial (Obrigatório):</strong></label><br />
            <select
              name="comunidade"
              value={editingProject ? '' : newProject.comunidade}
              onChange={handleInputChange}
              style={{ padding: '7px', minWidth: '190px' }}
            >
              <option value="">-- Selecione a Unidade --</option>
              {units.map((u) => (
                <option key={u._id} value={u.nome}>{u.nome}</option>
              ))}
            </select>
          </div>

          <div>
            <label><strong>2. Categoria:</strong></label><br />
            <select
              name="categoria"
              value={editingProject ? 'Cabelo' : newProject.categoria}
              onChange={handleInputChange}
              style={{ padding: '7px', minWidth: '170px' }}
            >
              {CATEGORIAS_SALAO.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div style={{ flex: '1 1 260px' }}>
            <label><strong>3. Procedimento / Serviço (Obrigatório):</strong></label><br />
            <select
              name="name"
              value={editingProject ? '' : newProject.name}
              onChange={handleInputChange}
              style={{ width: '100%', boxSizing: 'border-box', padding: '7px' }}
            >
              <option value="">-- Selecione o procedimento de {newProject.categoria} --</option>
              {procedimentosDaCategoriaAtual.map((item) => (
                <option key={item._id} value={item.nome}>
                  {item.nome} ({item.duracao || 60} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Valor do Serviço (R$):</label><br />
            <input
              type="text"
              readOnly
              value={newProject.valor ? `R$ ${Number(newProject.valor).toFixed(2).replace('.', ',')}` : 'Selecione o serviço'}
              style={{ width: '145px', padding: '7px', backgroundColor: '#f1f5f9', color: '#1e293b', fontWeight: 'bold', border: '1px solid #cbd5e1', borderRadius: '4px' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div>
            <label>Data do Atendimento:</label><br />
            <input
              type="date"
              name="data"
              value={editingProject ? '' : newProject.data}
              onChange={handleInputChange}
              style={{ padding: '6px' }}
            />
          </div>

          <div>
            <label>Horário:</label><br />
            <input
              type="time"
              name="horario"
              value={editingProject ? '' : newProject.horario}
              onChange={handleInputChange}
              style={{ padding: '6px' }}
            />
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label>Observações Iniciais (opcional):</label><br />
          <textarea
            name="description"
            rows="2"
            value={editingProject ? '' : newProject.description}
            onChange={handleInputChange}
            placeholder="Preferência de profissional, detalhes do procedimento..."
            style={{ width: '100%', boxSizing: 'border-box', padding: '7px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={handleAddProject}
            style={{ padding: '8px 16px', backgroundColor: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Confirmar Agendamento
          </button>
          <button
            type="button"
            onClick={limparFormularioAgendamento}
            style={{ padding: '8px 14px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Limpar Campos
          </button>
        </div>
      </section>
      {/* AGENDA DE ATENDIMENTOS ATIVOS */}
      <section id="projectList" style={{ backgroundColor: '#fff', padding: '18px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #eee', paddingBottom: '8px', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, color: '#880e4f' }}>
            AGENDA DE ATENDIMENTOS ATIVOS
          </h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ backgroundColor: '#fdf2f8', color: '#880e4f', border: '1px solid #f5d0fe', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}>
              Meus Agendamentos Ativos: R$ {totalMeusAgendamentosAtivos.toFixed(2).replace('.', ',')}
            </div>
            {isGestorSalao && (
              <div style={{ backgroundColor: '#e6f4ea', color: '#137333', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}>
                Faturamento Previsto (Filtrado): R$ {faturamentoPrevisto.toFixed(2).replace('.', ',')}
              </div>
            )}
          </div>
        </div>

        {mensagemProjeto.texto && (
          <div style={{ padding: '10px', marginBottom: '14px', borderRadius: '4px', backgroundColor: mensagemProjeto.tipo === 'erro' ? '#f8d7da' : '#d4edda', color: mensagemProjeto.tipo === 'erro' ? '#721c24' : '#155724' }}>
            {mensagemProjeto.texto}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end', backgroundColor: '#f8f9fa', padding: '12px', borderRadius: '6px', border: '1px solid #e9ecef', marginBottom: '15px' }}>
          <div style={{ flex: '1 1 210px' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Buscar na Agenda:</label><br />
            <input
              type="text"
              placeholder="Procedimento, unidade..."
              value={filtroProjeto.busca}
              onChange={(e) => setFiltroProjeto({ ...filtroProjeto, busca: e.target.value })}
              style={{ width: '100%', boxSizing: 'border-box', padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Categoria:</label><br />
            <select
              value={filtroProjeto.categoria}
              onChange={(e) => setFiltroProjeto({ ...filtroProjeto, categoria: e.target.value })}
              style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="Todas">Todas as Categorias</option>
              {CATEGORIAS_SALAO.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Ordenar por:</label><br />
            <select
              value={filtroProjeto.ordenacao}
              onChange={(e) => setFiltroProjeto({ ...filtroProjeto, ordenacao: e.target.value })}
              style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="data_recente">Data e Horário (Mais Próximo)</option>
              <option value="relevancia">Relevância (Minha Unidade)</option>
              {isGestorSalao && <option value="valor_maior">Maior Valor (R$)</option>}
              {isGestorSalao && <option value="valor_menor">Menor Valor (R$)</option>}
              <option value="nome_asc">Procedimento (A - Z)</option>
              <option value="nome_desc">Procedimento (Z - A)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setFiltroProjeto({ busca: '', categoria: 'Todas', ordenacao: 'data_recente' })}
            style={{ padding: '6px 12px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Limpar Filtros
          </button>
        </div>

        {editingProject && (
          <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fcd34d', padding: '14px', borderRadius: '6px', marginBottom: '16px' }}>
            <h4 style={{ marginTop: 0, color: '#92400e' }}>Editar / Concluir Atendimento</h4>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <div>
                <label style={{ fontSize: '13px' }}>Unidade:</label><br />
                <select name="comunidade" value={newProject.comunidade} onChange={handleInputChange} style={{ padding: '6px' }}>
                  {units.map((u) => (
                    <option key={u._id} value={u.nome}>{u.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Categoria:</label><br />
                <select name="categoria" value={newProject.categoria} onChange={handleInputChange} style={{ padding: '6px' }}>
                  {CATEGORIAS_SALAO.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Procedimento:</label><br />
                <select name="name" value={newProject.name} onChange={handleInputChange} style={{ padding: '6px', minWidth: '210px' }}>
                  <option value={newProject.name}>{newProject.name}</option>
                  {catalog
                    .filter((item) => item.categoria === newProject.categoria && item.nome !== newProject.name)
                    .map((item) => (
                      <option key={item._id} value={item.nome}>{item.nome}</option>
                    ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Data:</label><br />
                <input type="date" name="data" value={newProject.data} onChange={handleInputChange} style={{ padding: '5px' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Horário:</label><br />
                <input type="time" name="horario" value={newProject.horario} onChange={handleInputChange} style={{ padding: '5px' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Valor (R$):</label><br />
                <input type="text" readOnly value={`R$ ${Number(newProject.valor || 0).toFixed(2).replace('.', ',')}`} style={{ padding: '6px', width: '95px', backgroundColor: '#f1f5f9' }} />
              </div>
              <div>
                <label style={{ fontSize: '13px' }}>Status:</label><br />
                <select name="status" value={newProject.status} onChange={handleInputChange} style={{ padding: '6px' }}>
                  <option value="Ativo">Ativo (Agendado)</option>
                  <option value="Encerrado">Concluído (Baixar da Fila)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={handleUpdateProject} style={{ padding: '6px 14px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                Salvar Alterações
              </button>
              <button onClick={limparFormularioAgendamento} style={{ padding: '6px 12px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {projetosFiltradosEOrdenados.length === 0 ? (
          <p style={{ color: '#666' }}>Nenhum agendamento ativo encontrado para os filtros selecionados.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', textAlign: 'left' }}>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Procedimento</th>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Categoria</th>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Unidade</th>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Data / Hora</th>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Valor</th>
                  <th style={{ padding: '9px', border: '1px solid #ddd' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {projetosFiltradosEOrdenados.map((p) => {
                  const dono = isMeuAgendamento(p);
                  const podeAcessar = isGestorSalao || dono;
                  return (
                    <tr key={p._id}>
                      <td style={{ padding: '9px', border: '1px solid #ddd', fontWeight: 'bold' }}>{p.name}</td>
                      <td style={{ padding: '9px', border: '1px solid #ddd' }}>{p.categoria || 'Cabelo'}</td>
                      <td style={{ padding: '9px', border: '1px solid #ddd' }}>{p.comunidade}</td>
                      <td style={{ padding: '9px', border: '1px solid #ddd' }}>{p.data} às {p.horario} ({p.duracao || 60}m)</td>
                      <td style={{ padding: '9px', border: '1px solid #ddd', color: podeAcessar ? '#137333' : '#888', fontWeight: podeAcessar ? 'bold' : 'normal' }}>
                        {podeAcessar ? `R$ ${Number(p.valor || 0).toFixed(2).replace('.', ',')}` : 'Privado'}
                      </td>
                       <td style={{ padding: '9px', border: '1px solid #ddd' }}> 
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {podeAcessar ? (
                            <button
                              onClick={() => handleAbrirDetalhes(p)}
                              style={{ padding: '4px 9px', backgroundColor: '#17a2b8', color: '#fff', border: 'none', borderRadius: '3px', cursor: 'pointer' }}
                            >
                              Ficha / Detalhes
                            </button>
                          ) : (
                            <span style={{ color: '#888', fontSize: '13px', fontStyle: 'italic' }}>Privado</span>
                          )}
                          {isGestorSalao && (
                            <>
                              <button
                                onClick={() => handleEditProject(p)}
                                style={{ padding: '4px 9px', backgroundColor: '#ffc107', color: '#000', border: 'none', borderRadius: '3px', cursor: 'pointer' }}
                              >
                                Editar
                              </button>
                              <button
                                onClick={() => handleDeleteProject(p._id)}
                                style={{ padding: '4px 9px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '3px', cursor: 'pointer' }}
                              >
                                Excluir
                              </button>
                            </>
                          )}
                          {!isGestorSalao && dono && (
                            <button
                              onClick={() => handleDeleteProject(p._id)}
                              style={{ padding: '4px 9px', backgroundColor: '#dc3545', color: '#fff', border: 'none', borderRadius: '3px', cursor: 'pointer' }}
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* FICHA DE ATENDIMENTO E ANAMNESE */}
      {projetoSelecionado && (isGestorSalao || isMeuAgendamento(projetoSelecionado)) && (
        <section id="projectDetails" style={{ backgroundColor: '#f8fafc', padding: '18px', borderRadius: '8px', border: '2px solid #880e4f', marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ddd', paddingBottom: '8px', marginBottom: '12px' }}>
            <h3 style={{ margin: 0, color: '#880e4f' }}>
              FICHA DE ATENDIMENTO: {projetoSelecionado.name}
            </h3>
            <button
              onClick={() => { setProjetoSelecionado(null); setDetalhesForm({ tarefas_realizadas: '', comentarios: '' }); }}
              style={{ padding: '5px 12px', backgroundColor: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              Fechar Ficha
            </button>
          </div>

          <p style={{ margin: '4px 0' }}><strong>Categoria:</strong> {projetoSelecionado.categoria} | <strong>Unidade:</strong> {projetoSelecionado.comunidade}</p>
          <p style={{ margin: '4px 0' }}>
            <strong>Data e Horário:</strong> {projetoSelecionado.data} às {projetoSelecionado.horario} ({projetoSelecionado.duracao || 60} min)
            {' | '}<strong>Valor:</strong> R$ {Number(projetoSelecionado.valor || 0).toFixed(2).replace('.', ',')}
          </p>
          <p style={{ margin: '4px 0' }}><strong>Solicitante / Cliente:</strong> {projetoSelecionado.autor_nome} ({projetoSelecionado.autor_comunidade})</p>
          <p style={{ margin: '4px 0 14px 0' }}><strong>Observações Iniciais:</strong> {projetoSelecionado.description || 'Nenhuma observação informada.'}</p>

          {mensagemDetalhes.texto && (
            <div style={{ padding: '8px 12px', marginBottom: '12px', borderRadius: '4px', backgroundColor: mensagemDetalhes.tipo === 'erro' ? '#f8d7da' : '#d4edda', color: mensagemDetalhes.tipo === 'erro' ? '#721c24' : '#155724' }}>
              {mensagemDetalhes.texto}
            </div>
          )}

          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontWeight: 'bold' }}>Produtos Aplicados / Etapas Realizadas (Profissional):</label><br />
            <textarea
              rows="3"
              value={detalhesForm.tarefas_realizadas}
              onChange={(e) => setDetalhesForm({ ...detalhesForm, tarefas_realizadas: e.target.value })}
              placeholder="Ex: Coloração 7.1, máscara de hidratação profunda..."
              style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }}
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontWeight: 'bold' }}>Anamnese / Alergias e Preferências (Cliente ou Equipe):</label><br />
            <textarea
              rows="3"
              value={detalhesForm.comentarios}
              onChange={(e) => setDetalhesForm({ ...detalhesForm, comentarios: e.target.value })}
              placeholder="Ex: Pele sensível, alergia a acetona, preferência por temperatura morna..."
              style={{ width: '100%', boxSizing: 'border-box', padding: '8px', marginTop: '4px' }}
            />
          </div>

          <button
            onClick={handleSalvarDetalhes}
            style={{ padding: '8px 18px', backgroundColor: '#880e4f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Salvar Ficha de Atendimento
          </button>
        </section>
      )}
    </div>
  );
}

export default App;
