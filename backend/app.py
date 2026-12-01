import os
import re
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from bson.objectid import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app)

mongo_uri = os.environ.get("MONGO_URI", "mongodb://mongo:27017/")
client = MongoClient(mongo_uri)
db = client["salao_db"]

users_collection = db["users"]
projects_collection = db["projects"]
notifications_collection = db["notifications"]
catalog_collection = db["catalog"]
logs_collection = db["audit_logs"]
units_collection = db["units"]

PERFIS_VALIDOS = ["Gerente de Salão", "Profissional / Esteticista", "Cliente"]
GESTORES_SALAO = ["Gerente de Salão", "Profissional / Esteticista"]

UNIDADES_INICIAIS = ["Unidade Centro", "Unidade Vilar dos Teles", "Unidade Jardins"]

CATALOGO_INICIAL = {
    "Cabelo": [
        ("Lavagem", 40.00, 30),
        ("Corte", 70.00, 45),
        ("Escova progressiva", 220.00, 120),
        ("Escova modeladora", 85.00, 60),
        ("Hidratação e brilho", 95.00, 45),
        ("Cauterização e reconstrução", 130.00, 60),
        ("Peeling do couro cabeludo", 110.00, 45),
        ("Botox capilar", 160.00, 90),
    ],
    "Unhas": [
        ("Corte", 25.00, 30),
        ("Lixamento", 20.00, 30),
        ("Remoção ou hidratação das cutículas (cutilagem)", 35.00, 45),
        ("Aplicação de esmalte", 30.00, 30),
        ("Spa dos Pés e Mãos", 90.00, 60),
    ],
    "Estética Facial": [
        ("Limpeza de pele e hidratação", 140.00, 60),
        ("Peelings (químico, de diamante ou cristal)", 180.00, 60),
        ("Microagulhamento", 250.00, 60),
        ("Sobrancelhas e lábios", 120.00, 45),
        ("Preenchimento com ácido hialurônico", 850.00, 60),
        ("Toxina botulínica (Botox)", 950.00, 45),
    ],
    "Estética Corporal": [
        ("Drenagem linfática", 130.00, 60),
        ("Massagem modeladora e relaxante", 140.00, 60),
        ("Detox corporal e termoterapia", 160.00, 60),
        ("Depilação a laser", 200.00, 45),
        ("Criolipólise e ultrassom / lipocavitação", 320.00, 60),
    ],
    "Maquiagem": [
        ("Preparação da pele (skincare)", 80.00, 30),
        ("Uniformização e cobertura", 110.00, 45),
        ("Contorno, blush e iluminador", 120.00, 45),
        ("Selagem e fixação", 95.00, 30),
        ("Olhos, sobrancelhas e lábios", 130.00, 60),
    ],
    "Barbearia": [
        ("Barboterapia", 65.00, 45),
        ("Modelagem e depilação", 50.00, 30),
        ("Depilação a laser", 150.00, 45),
        ("Laser de baixa intensidade", 140.00, 45),
        ("Microagulhamento", 190.00, 60),
        ("Intradermoterapia / MMP", 240.00, 60),
        ("Micropigmentação", 450.00, 90),
    ],
}


def inicializar_dados_base():
    if units_collection.count_documents({}) == 0:
        units_collection.insert_many([{"nome": u} for u in UNIDADES_INICIAIS])

    if catalog_collection.count_documents({}) == 0:
        itens = []
        for categoria, procedimentos in CATALOGO_INICIAL.items():
            for nome, valor, duracao in procedimentos:
                itens.append(
                    {
                        "categoria": categoria,
                        "nome": nome,
                        "valor": valor,
                        "duracao": duracao,
                    }
                )
        if itens:
            catalog_collection.insert_many(itens)
    else:
        for categoria, procedimentos in CATALOGO_INICIAL.items():
            for nome, valor, duracao in procedimentos:
                catalog_collection.update_many(
                    {
                        "categoria": categoria,
                        "nome": nome,
                        "duracao": {"$exists": False},
                    },
                    {"$set": {"valor": valor, "duracao": duracao}},
                )


inicializar_dados_base()


def limpar_registros_expirados():
    limite_60_dias = datetime.utcnow() - timedelta(days=60)
    logs_collection.delete_many({"timestamp_utc": {"$lt": limite_60_dias}})
    notifications_collection.delete_many({"timestamp_utc": {"$lt": limite_60_dias}})


def serialize_doc(doc):
    doc["_id"] = str(doc["_id"])
    if "timestamp_utc" in doc:
        del doc["timestamp_utc"]
    return doc


def registrar_log(usuario_nome, usuario_perfil, acao, detalhes):
    limpar_registros_expirados()
    logs_collection.insert_one(
        {
            "data_hora": datetime.now().strftime("%d/%m/%Y %H:%M:%S"),
            "timestamp_utc": datetime.utcnow(),
            "usuario": usuario_nome or "Sistema",
            "perfil": usuario_perfil or "N/A",
            "acao": acao,
            "detalhes": detalhes,
        }
    )


def registrar_notificacao(
    destinatario_email, titulo, mensagem, tipo="info", unidade="Global"
):
    limpar_registros_expirados()
    notificacao = {
        "destinatario_email": destinatario_email,
        "titulo": titulo,
        "mensagem": mensagem,
        "tipo": tipo,
        "unidade": unidade,
        "email_status": f"Enviado para {destinatario_email or 'Todos os Clientes'}",
        "criado_em": datetime.now().strftime("%d/%m/%Y %H:%M"),
        "timestamp_utc": datetime.utcnow(),
    }
    res = notifications_collection.insert_one(notificacao)
    return serialize_doc(notificacao)


def hora_para_minutos(hhmm):
    partes = hhmm.split(":")
    return int(partes[0]) * 60 + int(partes[1])


def minutos_para_hora(minutos):
    h = minutos // 60
    m = minutos % 60
    return f"{h:02d}:{m:02d}"


def verificar_conflito_e_sugerir(data, horario, duracao_min, ignore_id=None):
    inicio_req = hora_para_minutos(horario)
    fim_req = inicio_req + duracao_min

    query = {"data": data, "status": "Ativo"}
    if ignore_id:
        query["_id"] = {"$ne": ignore_id}

    existentes = list(projects_collection.find(query))
    intervalos = []
    conflito = False

    for item in existentes:
        h_exist = item.get("horario", "")
        if not h_exist or ":" not in h_exist:
            continue
        ini = hora_para_minutos(h_exist)
        dur = int(item.get("duracao", 60))
        fim = ini + dur
        intervalos.append((ini, fim))
        if inicio_req < fim and fim_req > ini:
            conflito = True

    if not conflito:
        return None

    intervalos.sort(key=lambda x: x[0])
    candidato = max(inicio_req, 8 * 60)
    limite_fim_dia = 21 * 60

    for ini, fim in intervalos:
        if candidato + duracao_min <= ini:
            break
        if candidato < fim:
            candidato = fim

    if candidato + duracao_min <= limite_fim_dia:
        return minutos_para_hora(candidato)
    return "sem horários livres hoje (tente outra data)"


# =========================================================
# UNIDADES / FILIAIS (/units)
# =========================================================


@app.route("/units", methods=["GET"])
def get_units():
    unidades = list(units_collection.find().sort("nome", 1))
    return jsonify([serialize_doc(u) for u in unidades]), 200


@app.route("/units", methods=["POST"])
def add_unit():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {"error": "Apenas o Gerente de Salão pode cadastrar unidades/filiais."}
            ),
            422,
        )

    dados = request.get_json() or {}
    nome = dados.get("nome", "").strip()
    if not nome:
        return jsonify({"error": "Informe o nome da Unidade / Filial."}), 400

    if units_collection.find_one(
        {"nome": {"$regex": f"^{re.escape(nome)}$", "$options": "i"}}
    ):
        return jsonify({"error": "Esta Unidade / Filial já está cadastrada."}), 409

    nova = {"nome": nome}
    res = units_collection.insert_one(nova)
    registrar_log(
        req_nome, req_perfil, "Unidade - Cadastro", f"Cadastrou a filial '{nome}'."
    )
    return jsonify(serialize_doc(nova)), 201


@app.route("/units/<unit_id>", methods=["DELETE"])
def delete_unit(unit_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {"error": "Apenas o Gerente de Salão pode remover unidades/filiais."}
            ),
            422,
        )

    try:
        obj_id = ObjectId(unit_id)
    except Exception:
        return jsonify({"error": "ID de unidade inválido."}), 400

    alvo = units_collection.find_one({"_id": obj_id})
    if not alvo:
        return jsonify({"error": "Unidade não encontrada."}), 404

    units_collection.delete_one({"_id": obj_id})
    registrar_log(
        req_nome,
        req_perfil,
        "Unidade - Remoção",
        f"Removeu a filial '{alvo.get('nome')}'.",
    )
    return jsonify({"message": "Unidade removida com sucesso!"}), 200


@app.route("/logs", methods=["GET"])
def get_logs():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    if req_perfil != "Gerente de Salão":
        return jsonify({"error": "Acesso restrito ao Gerente de Salão."}), 403

    limpar_registros_expirados()
    lista = list(logs_collection.find().sort("_id", -1).limit(150))
    return jsonify([serialize_doc(l) for l in lista]), 200


@app.route("/logs", methods=["DELETE"])
def clear_logs():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()
    if req_perfil != "Gerente de Salão":
        return jsonify({"error": "Acesso restrito ao Gerente de Salão."}), 403

    logs_collection.delete_many({})
    registrar_log(
        req_nome,
        req_perfil,
        "Logs - Limpeza Manual",
        "Limpou o histórico de logs do sistema.",
    )
    return jsonify({"message": "Histórico de logs limpo com sucesso!"}), 200


@app.route("/catalog", methods=["GET"])
def get_catalog():
    itens = list(catalog_collection.find().sort("nome", 1))
    return jsonify([serialize_doc(i) for i in itens]), 200


@app.route("/catalog", methods=["POST"])
def add_catalog_item():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil not in GESTORES_SALAO:
        return (
            jsonify(
                {
                    "error": "Apenas Gerentes ou Profissionais podem cadastrar preços e procedimentos no catálogo."
                }
            ),
            422,
        )

    dados = request.get_json() or {}
    categoria = dados.get("categoria", "").strip()
    nome = dados.get("nome", "").strip()

    if not categoria or not nome:
        return jsonify({"error": "Informe a Categoria e o Nome do procedimento."}), 400

    try:
        valor = round(float(dados.get("valor", 0)), 2)
        duracao = int(dados.get("duracao", 60))
        if valor <= 0 or duracao < 15:
            return (
                jsonify(
                    {
                        "error": "Informe um valor maior que R$ 0 e duração mínima de 15 minutos."
                    }
                ),
                400,
            )
    except (ValueError, TypeError):
        return (
            jsonify(
                {"error": "Informe valor numérico (R$) e duração em minutos válidos."}
            ),
            400,
        )

    existente = catalog_collection.find_one(
        {
            "categoria": {"$regex": f"^{re.escape(categoria)}$", "$options": "i"},
            "nome": {"$regex": f"^{re.escape(nome)}$", "$options": "i"},
        }
    )
    if existente:
        catalog_collection.update_one(
            {"_id": existente["_id"]}, {"$set": {"valor": valor, "duracao": duracao}}
        )
        registrar_log(
            req_nome,
            req_perfil,
            "Catálogo - Atualização",
            f"Atualizou '{nome}' ({categoria}) para R$ {valor:.2f} ({duracao} min).",
        )
        existente["valor"] = valor
        existente["duracao"] = duracao
        return jsonify(serialize_doc(existente)), 200

    novo_item = {
        "categoria": categoria,
        "nome": nome,
        "valor": valor,
        "duracao": duracao,
    }
    res = catalog_collection.insert_one(novo_item)
    registrar_log(
        req_nome,
        req_perfil,
        "Catálogo - Adição",
        f"Adicionou '{nome}' ({categoria}) por R$ {valor:.2f} ({duracao} min).",
    )
    return jsonify(serialize_doc(novo_item)), 201


@app.route("/catalog/<item_id>", methods=["DELETE"])
def delete_catalog_item(item_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil not in GESTORES_SALAO:
        return (
            jsonify(
                {
                    "error": "Apenas Gerentes ou Profissionais podem remover procedimentos do catálogo."
                }
            ),
            422,
        )

    try:
        obj_id = ObjectId(item_id)
    except Exception:
        return jsonify({"error": "ID de item inválido."}), 400

    item = catalog_collection.find_one({"_id": obj_id})
    if not item:
        return jsonify({"error": "Procedimento não encontrado no catálogo."}), 404

    catalog_collection.delete_one({"_id": obj_id})
    registrar_log(
        req_nome,
        req_perfil,
        "Catálogo - Remoção",
        f"Removeu '{item.get('nome')}' da categoria '{item.get('categoria')}'.",
    )
    return jsonify({"message": "Procedimento removido do catálogo!"}), 200


@app.route("/projects", methods=["GET"])
def get_projects():
    todos = list(projects_collection.find({"status": {"$in": ["Ativo", "Encerrado"]}}))
    return jsonify([serialize_doc(p) for p in todos]), 200


@app.route("/projects", methods=["POST"])
def add_project():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_unidade = request.headers.get("X-User-Community", "").strip()
    req_autor_nome = request.headers.get("X-User-Name", "").strip()
    req_autor_email = request.headers.get("X-User-Email", "").strip().lower()

    if req_perfil not in PERFIS_VALIDOS:
        return (
            jsonify(
                {"error": "Acesso negado. Faça login para realizar um agendamento."}
            ),
            403,
        )

    dados = request.get_json() or {}
    nome = dados.get("name", "").strip()
    categoria = dados.get("categoria", "Cabelo").strip() or "Cabelo"
    unidade = dados.get("comunidade", "").strip()
    data = dados.get("data", "").strip()
    horario = dados.get("horario", "").strip()
    descricao = dados.get("description", "").strip()

    if not unidade or not categoria or not nome or not data or not horario:
        return (
            jsonify(
                {"error": "Selecione Unidade, Categoria, Procedimento, Data e Horário."}
            ),
            400,
        )

    item_catalogo = catalog_collection.find_one(
        {
            "categoria": {"$regex": f"^{re.escape(categoria)}$", "$options": "i"},
            "nome": {"$regex": f"^{re.escape(nome)}$", "$options": "i"},
        }
    )
    if not item_catalogo or float(item_catalogo.get("valor", 0)) <= 0:
        return (
            jsonify(
                {
                    "error": "Procedimento não encontrado no catálogo oficial com preço cadastrado."
                }
            ),
            400,
        )

    valor = round(float(item_catalogo["valor"]), 2)
    duracao = int(item_catalogo.get("duracao", 60))

    sugestao_horario = verificar_conflito_e_sugerir(data, horario, duracao)
    if sugestao_horario:
        return (
            jsonify(
                {
                    "error": f"Já existe agendamento nesse horário ({duracao} min de duração). Primeiro horário disponível para '{nome}': {sugestao_horario}."
                }
            ),
            409,
        )

    novo_agendamento = {
        "name": nome,
        "categoria": categoria,
        "comunidade": unidade,
        "data": data,
        "horario": horario,
        "duracao": duracao,
        "valor": valor,
        "description": descricao,
        "status": "Ativo",
        "autor_nome": req_autor_nome or "Não informado",
        "autor_email": req_autor_email,
        "autor_comunidade": req_unidade or unidade,
        "tarefas_realizadas": "",
        "comentarios": "",
    }

    resultado = projects_collection.insert_one(novo_agendamento)
    novo_agendamento["_id"] = str(resultado.inserted_id)

    registrar_log(
        req_autor_nome,
        req_perfil,
        "Novo Agendamento",
        f"Agendou '{nome}' ({duracao} min) em '{unidade}' para {data} às {horario} (R$ {valor:.2f}).",
    )
    registrar_notificacao(
        destinatario_email=req_autor_email or "equipe@studiobeleza.com",
        titulo="Confirmação de Agendamento",
        mensagem=f"Agendamento de '{nome}' confirmado para {data} às {horario} ({unidade}).",
        tipo="confirmacao",
        unidade=unidade,
    )

    return jsonify(novo_agendamento), 201


@app.route("/projects/<project_id>", methods=["PUT"])
def update_project(project_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_unidade = request.headers.get("X-User-Community", "").strip()
    req_autor_nome = request.headers.get("X-User-Name", "").strip()
    req_autor_email = request.headers.get("X-User-Email", "").strip().lower()

    if req_perfil not in PERFIS_VALIDOS:
        return jsonify({"error": "Acesso negado. Faça login para editar."}), 403

    try:
        obj_id = ObjectId(project_id)
    except Exception:
        return jsonify({"error": "ID de agendamento inválido."}), 400

    agendamento_atual = projects_collection.find_one({"_id": obj_id})
    if not agendamento_atual:
        return jsonify({"error": "Agendamento não encontrado."}), 404

    eh_dono = (
        req_autor_email
        and agendamento_atual.get("autor_email", "").lower() == req_autor_email
    ) or (
        agendamento_atual.get("autor_nome", "").strip().lower()
        == req_autor_nome.lower()
    )
    if req_perfil not in GESTORES_SALAO and not eh_dono:
        return (
            jsonify({"error": "Você só pode editar os seus próprios agendamentos."}),
            403,
        )

    dados = request.get_json() or {}
    novo_nome = dados.get("name", agendamento_atual.get("name", "")).strip()
    nova_categoria = (
        dados.get("categoria", agendamento_atual.get("categoria", "Cabelo")).strip()
        or "Cabelo"
    )
    nova_unidade = dados.get(
        "comunidade", agendamento_atual.get("comunidade", "")
    ).strip()
    nova_data = dados.get("data", agendamento_atual.get("data", "")).strip()
    novo_horario = dados.get("horario", agendamento_atual.get("horario", "")).strip()
    nova_descricao = dados.get(
        "description", agendamento_atual.get("description", "")
    ).strip()
    novo_status = dados.get("status", agendamento_atual.get("status", "Ativo")).strip()

    if not novo_nome or not nova_unidade or not nova_data or not novo_horario:
        return (
            jsonify(
                {"error": "Preencha Unidade, Categoria, Procedimento, Data e Horário."}
            ),
            400,
        )

    item_catalogo = catalog_collection.find_one(
        {
            "categoria": {"$regex": f"^{re.escape(nova_categoria)}$", "$options": "i"},
            "nome": {"$regex": f"^{re.escape(novo_nome)}$", "$options": "i"},
        }
    )
    novo_valor = (
        round(float(item_catalogo["valor"]), 2)
        if item_catalogo
        else round(float(agendamento_atual.get("valor", 0)), 2)
    )
    nova_duracao = (
        int(item_catalogo.get("duracao", agendamento_atual.get("duracao", 60)))
        if item_catalogo
        else int(agendamento_atual.get("duracao", 60))
    )

    if novo_status == "Ativo":
        sugestao = verificar_conflito_e_sugerir(
            nova_data, novo_horario, nova_duracao, ignore_id=obj_id
        )
        if sugestao:
            return (
                jsonify(
                    {
                        "error": f"Já existe agendamento nesse horário. Primeiro horário disponível para '{novo_nome}': {sugestao}."
                    }
                ),
                409,
            )

    campos_atualizados = {
        "name": novo_nome,
        "categoria": nova_categoria,
        "comunidade": nova_unidade,
        "data": nova_data,
        "horario": novo_horario,
        "duracao": nova_duracao,
        "valor": novo_valor,
        "description": nova_descricao,
        "status": novo_status,
    }
    if "tarefas_realizadas" in dados:
        campos_atualizados["tarefas_realizadas"] = dados["tarefas_realizadas"]
    if "comentarios" in dados:
        campos_atualizados["comentarios"] = dados["comentarios"]

    projects_collection.update_one({"_id": obj_id}, {"$set": campos_atualizados})
    atualizado = projects_collection.find_one({"_id": obj_id})
    registrar_log(
        req_autor_nome,
        req_perfil,
        "Atualização de Agendamento",
        f"Atualizou '{novo_nome}' (status: {novo_status}).",
    )
    return jsonify(serialize_doc(atualizado)), 200


@app.route("/projects/<project_id>", methods=["DELETE"])
def delete_project(project_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_autor_nome = request.headers.get("X-User-Name", "").strip()
    req_autor_email = request.headers.get("X-User-Email", "").strip().lower()

    if req_perfil not in PERFIS_VALIDOS:
        return (
            jsonify({"error": "Acesso negado. Faça login para excluir/cancelar."}),
            403,
        )

    try:
        obj_id = ObjectId(project_id)
    except Exception:
        return jsonify({"error": "ID de agendamento inválido."}), 400

    agendamento = projects_collection.find_one({"_id": obj_id})
    if not agendamento:
        return jsonify({"error": "Agendamento não encontrado."}), 404

    eh_dono = (
        req_autor_email
        and agendamento.get("autor_email", "").lower() == req_autor_email
    ) or (agendamento.get("autor_nome", "").strip().lower() == req_autor_nome.lower())
    if req_perfil not in GESTORES_SALAO and not eh_dono:
        return (
            jsonify(
                {
                    "error": "Você só pode cancelar/excluir os seus próprios agendamentos."
                }
            ),
            403,
        )

    projects_collection.update_one({"_id": obj_id}, {"$set": {"status": "Cancelado"}})
    registrar_log(
        req_autor_nome,
        req_perfil,
        "Cancelamento de Agendamento",
        f"Cancelou o agendamento '{agendamento.get('name')}'.",
    )
    return jsonify({"message": "Agendamento cancelado com sucesso!"}), 200


@app.route("/notifications", methods=["GET"])
def get_notifications():
    limpar_registros_expirados()
    lista = list(notifications_collection.find().sort("_id", -1).limit(60))
    return jsonify([serialize_doc(n) for n in lista]), 200


@app.route("/notifications", methods=["DELETE"])
def clear_notifications():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()
    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {
                    "error": "Apenas o Gerente de Salão pode limpar o histórico da Central de Promoções e Avisos."
                }
            ),
            422,
        )

    notifications_collection.delete_many({})
    registrar_log(
        req_nome,
        req_perfil,
        "Avisos - Limpeza Manual",
        "Limpou o histórico da Central de Promoções, Bônus e Confirmações.",
    )
    return (
        jsonify({"message": "Histórico de avisos e promoções limpo com sucesso!"}),
        200,
    )


@app.route("/notifications/promo", methods=["POST"])
def send_promo_notification():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {"error": "Apenas o Gerente de Salão pode enviar promoções e bônus."}
            ),
            422,
        )

    dados = request.get_json() or {}
    tipo = dados.get("tipo", "promocao").strip()
    titulo = dados.get("titulo", "").strip()
    mensagem = dados.get("mensagem", "").strip()
    publico = dados.get("publico", "todos").strip()
    clientes_selecionados = dados.get("clientes_selecionados", [])

    if not titulo or not mensagem:
        return (
            jsonify({"error": "Preencha o título e a mensagem da promoção ou bônus."}),
            400,
        )

    if publico == "selecionados":
        if not clientes_selecionados:
            return (
                jsonify(
                    {
                        "error": "Selecione ao menos um cliente para enviar a promoção/bônus."
                    }
                ),
                400,
            )
        enviados = []
        for email_cli in clientes_selecionados:
            email_limpo = str(email_cli).strip().lower()
            if email_limpo:
                enviados.append(
                    registrar_notificacao(
                        email_limpo, titulo, mensagem, tipo=tipo, unidade="Fidelidade"
                    )
                )
        registrar_log(
            req_nome,
            req_perfil,
            "Promoção Direcionada",
            f"Enviou '{titulo}' para {len(enviados)} cliente(s) selecionado(s).",
        )
        return (
            jsonify(
                {
                    "message": f"Promoção enviada para {len(enviados)} cliente(s)!",
                    "enviados": enviados,
                }
            ),
            201,
        )

    notif = registrar_notificacao(
        "todos@clientes.com", titulo, mensagem, tipo=tipo, unidade="Todas as Unidades"
    )
    registrar_log(
        req_nome,
        req_perfil,
        "Promoção Geral",
        f"Enviou '{titulo}' para todos os clientes.",
    )
    return (
        jsonify(
            {
                "message": "Promoção/bônus enviado para todos os clientes!",
                "enviados": [notif],
            }
        ),
        201,
    )


@app.route("/auth/register", methods=["POST"])
def register():
    dados = request.get_json() or {}
    nome = dados.get("nome", "").strip()
    email = dados.get("email", "").strip().lower()
    senha = dados.get("senha", "").strip()
    nivel_acesso = dados.get("nivel_acesso", "Cliente").strip()
    comunidade = dados.get("comunidade", "").strip()

    if not nome or not email or not senha or not comunidade:
        return (
            jsonify({"error": "Preencha Nome, E-mail, Senha e Unidade / Filial."}),
            400,
        )

    if nivel_acesso not in PERFIS_VALIDOS:
        nivel_acesso = "Cliente"

    if users_collection.find_one({"email": email}):
        return jsonify({"error": "Este e-mail já está cadastrado."}), 409

    novo_usuario = {
        "nome": nome,
        "email": email,
        "senha": generate_password_hash(senha),
        "nivel_acesso": nivel_acesso,
        "comunidade": comunidade,
    }
    res = users_collection.insert_one(novo_usuario)
    registrar_log(
        nome,
        nivel_acesso,
        "Cadastro de Usuário",
        f"Novo usuário '{nome}' ({nivel_acesso}) na unidade '{comunidade}'.",
    )
    return (
        jsonify(
            {
                "message": "Cadastro realizado com sucesso!",
                "user": {
                    "_id": str(res.inserted_id),
                    "nome": nome,
                    "email": email,
                    "nivel_acesso": nivel_acesso,
                    "comunidade": comunidade,
                },
            }
        ),
        201,
    )


@app.route("/auth/login", methods=["POST"])
def login():
    dados = request.get_json() or {}
    email = dados.get("email", "").strip().lower()
    senha = dados.get("senha", "").strip()

    if not email or not senha:
        return jsonify({"error": "Informe e-mail e senha."}), 400

    usuario = users_collection.find_one({"email": email})
    if not usuario or not check_password_hash(usuario.get("senha", ""), senha):
        return jsonify({"error": "E-mail ou senha inválidos."}), 401

    registrar_log(
        usuario.get("nome"),
        usuario.get("nivel_acesso"),
        "Login no Sistema",
        f"Usuário '{usuario.get('email')}' acessou o sistema.",
    )
    return (
        jsonify(
            {
                "user": {
                    "_id": str(usuario["_id"]),
                    "nome": usuario.get("nome"),
                    "email": usuario.get("email"),
                    "nivel_acesso": usuario.get("nivel_acesso"),
                    "comunidade": usuario.get("comunidade"),
                }
            }
        ),
        200,
    )


@app.route("/auth/recover", methods=["POST"])
def recover_password():
    dados = request.get_json() or {}
    email = dados.get("email", "").strip().lower()
    comunidade = dados.get("comunidade", "").strip()
    nova_senha = dados.get("nova_senha", "").strip()

    if not email or not comunidade or not nova_senha:
        return (
            jsonify({"error": "Preencha E-mail, Unidade / Filial e Nova Senha."}),
            400,
        )

    usuario = users_collection.find_one({"email": email})
    if (
        not usuario
        or usuario.get("comunidade", "").strip().lower() != comunidade.lower()
    ):
        return jsonify({"error": "Dados de recuperação não conferem."}), 404

    users_collection.update_one(
        {"_id": usuario["_id"]}, {"$set": {"senha": generate_password_hash(nova_senha)}}
    )
    registrar_log(
        usuario.get("nome"),
        usuario.get("nivel_acesso"),
        "Recuperação de Senha",
        f"Senha redefinida para '{email}'.",
    )
    return jsonify({"message": "Senha redefinida com sucesso! Faça login."}), 200


@app.route("/users", methods=["GET"])
def get_users():
    nome = request.args.get("nome", "").strip()
    nivel_acesso = request.args.get("nivel_acesso", "").strip()
    comunidade = request.args.get("comunidade", "").strip()

    query = {}
    if nome:
        query["nome"] = {"$regex": re.escape(nome), "$options": "i"}
    if nivel_acesso:
        query["nivel_acesso"] = nivel_acesso
    if comunidade:
        query["comunidade"] = {"$regex": re.escape(comunidade), "$options": "i"}

    usuarios = list(users_collection.find(query, {"senha": 0}))
    return jsonify([serialize_doc(u) for u in usuarios]), 200


@app.route("/users/<user_id>", methods=["PUT"])
def update_user(user_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()
    if req_perfil != "Gerente de Salão":
        return (
            jsonify({"error": "Apenas o Gerente de Salão pode alterar usuários."}),
            422,
        )

    try:
        obj_id = ObjectId(user_id)
    except Exception:
        return jsonify({"error": "ID de usuário inválido."}), 400

    dados = request.get_json() or {}
    campos = {}
    if "nome" in dados and dados["nome"].strip():
        campos["nome"] = dados["nome"].strip()
    if "nivel_acesso" in dados and dados["nivel_acesso"].strip() in PERFIS_VALIDOS:
        campos["nivel_acesso"] = dados["nivel_acesso"].strip()
    if "comunidade" in dados and dados["comunidade"].strip():
        campos["comunidade"] = dados["comunidade"].strip()

    if not campos:
        return jsonify({"error": "Nenhum campo válido para atualizar."}), 400

    users_collection.update_one({"_id": obj_id}, {"$set": campos})
    atualizado = users_collection.find_one({"_id": obj_id}, {"senha": 0})
    if not atualizado:
        return jsonify({"error": "Usuário não encontrado."}), 404

    registrar_log(
        req_nome,
        req_perfil,
        "Atualização de Usuário",
        f"Atualizou dados de '{atualizado.get('nome')}'.",
    )
    return jsonify(serialize_doc(atualizado)), 200


@app.route("/users/<user_id>", methods=["DELETE"])
def delete_user(user_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()
    if req_perfil != "Gerente de Salão":
        return (
            jsonify({"error": "Apenas o Gerente de Salão pode remover usuários."}),
            422,
        )

    try:
        obj_id = ObjectId(user_id)
    except Exception:
        return jsonify({"error": "ID de usuário inválido."}), 400

    alvo = users_collection.find_one({"_id": obj_id})
    if not alvo:
        return jsonify({"error": "Usuário não encontrado."}), 404

    users_collection.delete_one({"_id": obj_id})
    registrar_log(
        req_nome,
        req_perfil,
        "Remoção de Usuário",
        f"Removeu o usuário '{alvo.get('nome')}'.",
    )
    return jsonify({"message": "Usuário removido com sucesso!"}), 200


# =========================================================
# BANNER ROTATIVO (ATÉ 5 FOTOS — EXCLUSIVO GERENTE)
# =========================================================

banners_collection = db["banners"]


@app.route("/banners", methods=["GET"])
def get_banners():
    fotos = list(banners_collection.find().sort("_id", 1).limit(5))
    return jsonify([serialize_doc(f) for f in fotos]), 200


@app.route("/banners", methods=["POST"])
def add_banner():
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {
                    "error": "Apenas o Gerente de Salão pode gerenciar as fotos do banner."
                }
            ),
            422,
        )

    if banners_collection.count_documents({}) >= 5:
        return (
            jsonify(
                {
                    "error": "Limite máximo de 5 fotos atingido. Remova uma foto antes de enviar outra."
                }
            ),
            400,
        )

    dados = request.get_json() or {}
    imagem_base64 = dados.get("imagem", "").strip()
    legenda = dados.get("legenda", "").strip()

    if not imagem_base64.startswith("data:image/"):
        return (
            jsonify(
                {"error": "Selecione um arquivo de imagem válido (JPG, PNG ou WebP)."}
            ),
            400,
        )

    novo_banner = {
        "imagem": imagem_base64,
        "legenda": legenda or "Studio Beleza & Estética",
    }
    res = banners_collection.insert_one(novo_banner)
    registrar_log(
        req_nome,
        req_perfil,
        "Banner - Upload de Foto",
        f"Adicionou foto ao carrossel ({novo_banner['legenda']}).",
    )
    return jsonify(serialize_doc(novo_banner)), 201


@app.route("/banners/<banner_id>", methods=["DELETE"])
def delete_banner(banner_id):
    req_perfil = request.headers.get("X-User-Role", "").strip()
    req_nome = request.headers.get("X-User-Name", "").strip()

    if req_perfil != "Gerente de Salão":
        return (
            jsonify(
                {"error": "Apenas o Gerente de Salão pode remover fotos do banner."}
            ),
            422,
        )

    try:
        obj_id = ObjectId(banner_id)
    except Exception:
        return jsonify({"error": "ID de banner inválido."}), 400

    alvo = banners_collection.find_one({"_id": obj_id})
    if not alvo:
        return jsonify({"error": "Foto não encontrada."}), 404

    banners_collection.delete_one({"_id": obj_id})
    registrar_log(
        req_nome,
        req_perfil,
        "Banner - Remoção",
        "Removeu uma foto do carrossel principal.",
    )
    return jsonify({"message": "Foto removida do banner!"}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
