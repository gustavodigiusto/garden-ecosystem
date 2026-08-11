  -- ========================================================
  -- 0009_source_detail.sql - corrige indice do 0001
  --
  -- O 0001 criou indice UNICO em core.person(source_detail)
  -- para garantir a idempotencia da importacao do Care-Tracker,
  -- onde o valor e 'caretracker:<id-original>' e realmente unico
  -- por pessoa.
  --
  -- O erro: `source_detail` tambem guarda a ORIGEM descritiva de
  -- quem chega pelo site ('agendar', 'lista-de-espera'), que NAO
  -- e unica - varias pessoas chegam pelo mesmo caminho. Com o
  -- indice antigo, o segundo paciente a agendar pelo site batia
  -- em "duplicate key value violates unique constraint".
  --
  -- Correcao: o indice passa a valer somente para as chaves de
  -- importacao. A idempotencia continua garantida; a origem
  -- descritiva volta a poder se repetir.
  -- ========================================================

  drop index if exists core.person_source_detail_uniq;

  create unique index person_import_ref_uniq
    on core.person (source_detail)
    where source_detail like 'caretracker:%';

  comment on index core.person_import_ref_uniq is
    'Idempotencia de importacao. Vale so para chaves externas '
    'com prefixo conhecido - origem descritiva pode repetir.';

  -- --------------------------------------------------------
  -- Verificacao
  -- --------------------------------------------------------
  do $$
  declare
    v_n int;
  begin
    if exists (
      select 1 from pg_class
      where relname = 'person_source_detail_uniq'
    ) then
      raise exception 'indice antigo ainda existe';
    end if;

    if not exists (
      select 1 from pg_class
      where relname = 'person_import_ref_uniq'
    ) then
      raise exception 'indice novo nao foi criado';
    end if;

    -- as 21 pessoas importadas continuam com chave unica
    select count(*) into v_n
    from core.person
    where source_detail like 'caretracker:%';

    raise notice 'ok - % pessoas importadas mantem chave unica', v_n;
  end $$;
