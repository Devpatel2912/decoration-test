--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5

-- Started on 2025-10-02 01:00:05

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 889 (class 1247 OID 25159)
-- Name: document_type; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.document_type AS ENUM (
    'image',
    'pdf'
);


ALTER TYPE public.document_type OWNER TO postgres;

--
-- TOC entry 892 (class 1247 OID 25164)
-- Name: tool_condition; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tool_condition AS ENUM (
    'Good',
    'Damaged',
    'Missing'
);


ALTER TYPE public.tool_condition OWNER TO postgres;

--
-- TOC entry 895 (class 1247 OID 25172)
-- Name: user_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.user_role AS ENUM (
    'admin',
    'viewer'
);


ALTER TYPE public.user_role OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 217 (class 1259 OID 25177)
-- Name: carpets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.carpets (
    id integer NOT NULL,
    item_id integer NOT NULL,
    size character varying(100)
);


ALTER TABLE public.carpets OWNER TO postgres;

--
-- TOC entry 218 (class 1259 OID 25182)
-- Name: carpets_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.carpets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.carpets_id_seq OWNER TO postgres;

--
-- TOC entry 5193 (class 0 OID 0)
-- Dependencies: 218
-- Name: carpets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.carpets_id_seq OWNED BY public.carpets.id;


--
-- TOC entry 219 (class 1259 OID 25183)
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    name character varying(50) NOT NULL
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 25186)
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.categories_id_seq OWNER TO postgres;

--
-- TOC entry 5194 (class 0 OID 0)
-- Dependencies: 220
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- TOC entry 221 (class 1259 OID 25187)
-- Name: design_images; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.design_images (
    id integer NOT NULL,
    event_id integer NOT NULL,
    image_url text NOT NULL,
    notes text,
    uploaded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.design_images OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 25193)
-- Name: design_images_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.design_images_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.design_images_id_seq OWNER TO postgres;

--
-- TOC entry 5195 (class 0 OID 0)
-- Dependencies: 222
-- Name: design_images_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.design_images_id_seq OWNED BY public.design_images.id;


--
-- TOC entry 223 (class 1259 OID 25194)
-- Name: event_cost_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.event_cost_items (
    id integer NOT NULL,
    event_id integer NOT NULL,
    description text,
    amount numeric(10,2) NOT NULL,
    document_url text,
    document_type public.document_type,
    uploaded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.event_cost_items OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 25200)
-- Name: event_cost_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.event_cost_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.event_cost_items_id_seq OWNER TO postgres;

--
-- TOC entry 5196 (class 0 OID 0)
-- Dependencies: 224
-- Name: event_cost_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.event_cost_items_id_seq OWNED BY public.event_cost_items.id;


--
-- TOC entry 225 (class 1259 OID 25201)
-- Name: event_templates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.event_templates (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.event_templates OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 25205)
-- Name: event_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.event_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.event_templates_id_seq OWNER TO postgres;

--
-- TOC entry 5197 (class 0 OID 0)
-- Dependencies: 226
-- Name: event_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.event_templates_id_seq OWNED BY public.event_templates.id;


--
-- TOC entry 227 (class 1259 OID 25206)
-- Name: events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.events (
    id integer NOT NULL,
    template_id integer NOT NULL,
    year_id integer NOT NULL,
    date date NOT NULL,
    location character varying(255) NOT NULL,
    description text,
    cover_image text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.events OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 25212)
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.events_id_seq OWNER TO postgres;

--
-- TOC entry 5198 (class 0 OID 0)
-- Dependencies: 228
-- Name: events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.events_id_seq OWNED BY public.events.id;


--
-- TOC entry 229 (class 1259 OID 25213)
-- Name: fabric; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.fabric (
    id integer NOT NULL,
    item_id integer NOT NULL,
    fabric_type character varying(50),
    size character varying(255)
);


ALTER TABLE public.fabric OWNER TO postgres;

--
-- TOC entry 5199 (class 0 OID 0)
-- Dependencies: 229
-- Name: COLUMN fabric.size; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.fabric.size IS 'Size of the fabric (e.g., 150x200cm, Standard, etc.)';


--
-- TOC entry 230 (class 1259 OID 25216)
-- Name: fabric_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.fabric_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.fabric_id_seq OWNER TO postgres;

--
-- TOC entry 5200 (class 0 OID 0)
-- Dependencies: 230
-- Name: fabric_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.fabric_id_seq OWNED BY public.fabric.id;


--
-- TOC entry 231 (class 1259 OID 25217)
-- Name: final_decoration_images; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.final_decoration_images (
    id integer NOT NULL,
    event_id integer NOT NULL,
    image_url text NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.final_decoration_images OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 25223)
-- Name: final_decoration_images_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.final_decoration_images_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.final_decoration_images_id_seq OWNER TO postgres;

--
-- TOC entry 5201 (class 0 OID 0)
-- Dependencies: 232
-- Name: final_decoration_images_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.final_decoration_images_id_seq OWNED BY public.final_decoration_images.id;


--
-- TOC entry 233 (class 1259 OID 25224)
-- Name: frame_structures; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.frame_structures (
    id integer NOT NULL,
    item_id integer NOT NULL,
    frame_type character varying(50),
    dimensions character varying(100)
);


ALTER TABLE public.frame_structures OWNER TO postgres;

--
-- TOC entry 5202 (class 0 OID 0)
-- Dependencies: 233
-- Name: TABLE frame_structures; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.frame_structures IS 'Frame structures with type and dimensions only';


--
-- TOC entry 234 (class 1259 OID 25227)
-- Name: frame_structures_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.frame_structures_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.frame_structures_id_seq OWNER TO postgres;

--
-- TOC entry 5203 (class 0 OID 0)
-- Dependencies: 234
-- Name: frame_structures_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.frame_structures_id_seq OWNED BY public.frame_structures.id;


--
-- TOC entry 235 (class 1259 OID 25228)
-- Name: furniture; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.furniture (
    id integer NOT NULL,
    item_id integer NOT NULL,
    dimensions character varying(100),
    material character varying(255)
);


ALTER TABLE public.furniture OWNER TO postgres;

--
-- TOC entry 5204 (class 0 OID 0)
-- Dependencies: 235
-- Name: TABLE furniture; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.furniture IS 'Furniture with dimensions only';


--
-- TOC entry 5205 (class 0 OID 0)
-- Dependencies: 235
-- Name: COLUMN furniture.material; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.furniture.material IS 'Material used for the furniture (e.g., Wood, Metal, Plastic)';


--
-- TOC entry 236 (class 1259 OID 25231)
-- Name: furniture_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.furniture_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.furniture_id_seq OWNER TO postgres;

--
-- TOC entry 5206 (class 0 OID 0)
-- Dependencies: 236
-- Name: furniture_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.furniture_id_seq OWNED BY public.furniture.id;


--
-- TOC entry 237 (class 1259 OID 25232)
-- Name: inventory_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inventory_items (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    category_id integer NOT NULL,
    storage_location character varying(255),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    item_image text
);


ALTER TABLE public.inventory_items OWNER TO postgres;

--
-- TOC entry 238 (class 1259 OID 25238)
-- Name: inventory_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.inventory_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inventory_items_id_seq OWNER TO postgres;

--
-- TOC entry 5207 (class 0 OID 0)
-- Dependencies: 238
-- Name: inventory_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.inventory_items_id_seq OWNED BY public.inventory_items.id;


--
-- TOC entry 239 (class 1259 OID 25239)
-- Name: inventory_stock; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inventory_stock (
    id integer NOT NULL,
    item_id integer NOT NULL,
    quantity_available numeric(10,2) DEFAULT 0 NOT NULL,
    total_stock numeric(10,2) DEFAULT 0
);


ALTER TABLE public.inventory_stock OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 25243)
-- Name: inventory_stock_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.inventory_stock_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inventory_stock_id_seq OWNER TO postgres;

--
-- TOC entry 5208 (class 0 OID 0)
-- Dependencies: 240
-- Name: inventory_stock_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.inventory_stock_id_seq OWNED BY public.inventory_stock.id;


--
-- TOC entry 241 (class 1259 OID 25244)
-- Name: material_issuances; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.material_issuances (
    id integer NOT NULL,
    event_id integer NOT NULL,
    item_id integer NOT NULL,
    quantity_issued numeric(10,2) NOT NULL,
    notes text,
    issued_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    transaction_type character varying(10),
    CONSTRAINT material_issuances_transaction_type_check CHECK (((transaction_type)::text = ANY (ARRAY[('IN'::character varying)::text, ('OUT'::character varying)::text])))
);


ALTER TABLE public.material_issuances OWNER TO postgres;

--
-- TOC entry 242 (class 1259 OID 25251)
-- Name: material_issuances_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.material_issuances_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.material_issuances_id_seq OWNER TO postgres;

--
-- TOC entry 5209 (class 0 OID 0)
-- Dependencies: 242
-- Name: material_issuances_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.material_issuances_id_seq OWNED BY public.material_issuances.id;


--
-- TOC entry 243 (class 1259 OID 25252)
-- Name: murti_sets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.murti_sets (
    id integer NOT NULL,
    item_id integer NOT NULL,
    set_number character varying(100),
    material character varying(50),
    dimensions character varying(100)
);


ALTER TABLE public.murti_sets OWNER TO postgres;

--
-- TOC entry 244 (class 1259 OID 25255)
-- Name: murti_sets_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.murti_sets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.murti_sets_id_seq OWNER TO postgres;

--
-- TOC entry 5210 (class 0 OID 0)
-- Dependencies: 244
-- Name: murti_sets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.murti_sets_id_seq OWNED BY public.murti_sets.id;


--
-- TOC entry 260 (class 1259 OID 33350)
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.schema_migrations (
    id integer NOT NULL,
    migration_name character varying(255) NOT NULL,
    executed_at timestamp without time zone DEFAULT now(),
    checksum character varying(64)
);


ALTER TABLE public.schema_migrations OWNER TO postgres;

--
-- TOC entry 259 (class 1259 OID 33349)
-- Name: schema_migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.schema_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.schema_migrations_id_seq OWNER TO postgres;

--
-- TOC entry 5211 (class 0 OID 0)
-- Dependencies: 259
-- Name: schema_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.schema_migrations_id_seq OWNED BY public.schema_migrations.id;


--
-- TOC entry 245 (class 1259 OID 25256)
-- Name: stationery; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stationery (
    id integer NOT NULL,
    item_id integer NOT NULL,
    specifications character varying(255)
);


ALTER TABLE public.stationery OWNER TO postgres;

--
-- TOC entry 246 (class 1259 OID 25259)
-- Name: stationery_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.stationery_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.stationery_id_seq OWNER TO postgres;

--
-- TOC entry 5212 (class 0 OID 0)
-- Dependencies: 246
-- Name: stationery_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.stationery_id_seq OWNED BY public.stationery.id;


--
-- TOC entry 247 (class 1259 OID 25260)
-- Name: thermocol_materials; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.thermocol_materials (
    id integer NOT NULL,
    item_id integer NOT NULL,
    thermocol_type character varying(50),
    dimensions character varying(100),
    density numeric(10,2),
    thickness character varying(255)
);


ALTER TABLE public.thermocol_materials OWNER TO postgres;

--
-- TOC entry 5213 (class 0 OID 0)
-- Dependencies: 247
-- Name: COLUMN thermocol_materials.thickness; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.thermocol_materials.thickness IS 'Thickness specification of the thermocol material';


--
-- TOC entry 248 (class 1259 OID 25263)
-- Name: thermocol_materials_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.thermocol_materials_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.thermocol_materials_id_seq OWNER TO postgres;

--
-- TOC entry 5214 (class 0 OID 0)
-- Dependencies: 248
-- Name: thermocol_materials_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.thermocol_materials_id_seq OWNED BY public.thermocol_materials.id;


--
-- TOC entry 249 (class 1259 OID 25264)
-- Name: tool_inventory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tool_inventory (
    id integer NOT NULL,
    tool_id integer NOT NULL,
    quantity_available integer DEFAULT 0 NOT NULL,
    condition public.tool_condition DEFAULT 'Good'::public.tool_condition
);


ALTER TABLE public.tool_inventory OWNER TO postgres;

--
-- TOC entry 250 (class 1259 OID 25269)
-- Name: tool_inventory_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tool_inventory_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tool_inventory_id_seq OWNER TO postgres;

--
-- TOC entry 5215 (class 0 OID 0)
-- Dependencies: 250
-- Name: tool_inventory_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tool_inventory_id_seq OWNED BY public.tool_inventory.id;


--
-- TOC entry 251 (class 1259 OID 25270)
-- Name: tool_issuances; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tool_issuances (
    id integer NOT NULL,
    event_id integer NOT NULL,
    tool_id integer NOT NULL,
    quantity_issued integer NOT NULL,
    condition public.tool_condition DEFAULT 'Good'::public.tool_condition,
    notes text,
    issued_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.tool_issuances OWNER TO postgres;

--
-- TOC entry 252 (class 1259 OID 25277)
-- Name: tool_issuances_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tool_issuances_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tool_issuances_id_seq OWNER TO postgres;

--
-- TOC entry 5216 (class 0 OID 0)
-- Dependencies: 252
-- Name: tool_issuances_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tool_issuances_id_seq OWNED BY public.tool_issuances.id;


--
-- TOC entry 253 (class 1259 OID 25278)
-- Name: tools; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tools (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    image_url text,
    notes text
);


ALTER TABLE public.tools OWNER TO postgres;

--
-- TOC entry 254 (class 1259 OID 25283)
-- Name: tools_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tools_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tools_id_seq OWNER TO postgres;

--
-- TOC entry 5217 (class 0 OID 0)
-- Dependencies: 254
-- Name: tools_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tools_id_seq OWNED BY public.tools.id;


--
-- TOC entry 255 (class 1259 OID 25284)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username character varying(50) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role public.user_role NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 256 (class 1259 OID 25288)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- TOC entry 5218 (class 0 OID 0)
-- Dependencies: 256
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 257 (class 1259 OID 25289)
-- Name: years; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.years (
    id integer NOT NULL,
    year_name character varying(10) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    event_template_id integer
);


ALTER TABLE public.years OWNER TO postgres;

--
-- TOC entry 258 (class 1259 OID 25293)
-- Name: years_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.years_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.years_id_seq OWNER TO postgres;

--
-- TOC entry 5219 (class 0 OID 0)
-- Dependencies: 258
-- Name: years_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.years_id_seq OWNED BY public.years.id;


--
-- TOC entry 4861 (class 2604 OID 25294)
-- Name: carpets id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.carpets ALTER COLUMN id SET DEFAULT nextval('public.carpets_id_seq'::regclass);


--
-- TOC entry 4862 (class 2604 OID 25295)
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- TOC entry 4863 (class 2604 OID 25296)
-- Name: design_images id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.design_images ALTER COLUMN id SET DEFAULT nextval('public.design_images_id_seq'::regclass);


--
-- TOC entry 4865 (class 2604 OID 25297)
-- Name: event_cost_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_cost_items ALTER COLUMN id SET DEFAULT nextval('public.event_cost_items_id_seq'::regclass);


--
-- TOC entry 4867 (class 2604 OID 25298)
-- Name: event_templates id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_templates ALTER COLUMN id SET DEFAULT nextval('public.event_templates_id_seq'::regclass);


--
-- TOC entry 4869 (class 2604 OID 25299)
-- Name: events id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- TOC entry 4871 (class 2604 OID 25300)
-- Name: fabric id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fabric ALTER COLUMN id SET DEFAULT nextval('public.fabric_id_seq'::regclass);


--
-- TOC entry 4872 (class 2604 OID 25301)
-- Name: final_decoration_images id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.final_decoration_images ALTER COLUMN id SET DEFAULT nextval('public.final_decoration_images_id_seq'::regclass);


--
-- TOC entry 4874 (class 2604 OID 25302)
-- Name: frame_structures id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.frame_structures ALTER COLUMN id SET DEFAULT nextval('public.frame_structures_id_seq'::regclass);


--
-- TOC entry 4875 (class 2604 OID 25303)
-- Name: furniture id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.furniture ALTER COLUMN id SET DEFAULT nextval('public.furniture_id_seq'::regclass);


--
-- TOC entry 4876 (class 2604 OID 25304)
-- Name: inventory_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_items ALTER COLUMN id SET DEFAULT nextval('public.inventory_items_id_seq'::regclass);


--
-- TOC entry 4878 (class 2604 OID 25305)
-- Name: inventory_stock id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_stock ALTER COLUMN id SET DEFAULT nextval('public.inventory_stock_id_seq'::regclass);


--
-- TOC entry 4881 (class 2604 OID 25306)
-- Name: material_issuances id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material_issuances ALTER COLUMN id SET DEFAULT nextval('public.material_issuances_id_seq'::regclass);


--
-- TOC entry 4883 (class 2604 OID 25307)
-- Name: murti_sets id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.murti_sets ALTER COLUMN id SET DEFAULT nextval('public.murti_sets_id_seq'::regclass);


--
-- TOC entry 4897 (class 2604 OID 33353)
-- Name: schema_migrations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schema_migrations ALTER COLUMN id SET DEFAULT nextval('public.schema_migrations_id_seq'::regclass);


--
-- TOC entry 4884 (class 2604 OID 25308)
-- Name: stationery id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stationery ALTER COLUMN id SET DEFAULT nextval('public.stationery_id_seq'::regclass);


--
-- TOC entry 4885 (class 2604 OID 25309)
-- Name: thermocol_materials id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thermocol_materials ALTER COLUMN id SET DEFAULT nextval('public.thermocol_materials_id_seq'::regclass);


--
-- TOC entry 4886 (class 2604 OID 25310)
-- Name: tool_inventory id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_inventory ALTER COLUMN id SET DEFAULT nextval('public.tool_inventory_id_seq'::regclass);


--
-- TOC entry 4889 (class 2604 OID 25311)
-- Name: tool_issuances id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_issuances ALTER COLUMN id SET DEFAULT nextval('public.tool_issuances_id_seq'::regclass);


--
-- TOC entry 4892 (class 2604 OID 25312)
-- Name: tools id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tools ALTER COLUMN id SET DEFAULT nextval('public.tools_id_seq'::regclass);


--
-- TOC entry 4893 (class 2604 OID 25313)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 4895 (class 2604 OID 25314)
-- Name: years id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.years ALTER COLUMN id SET DEFAULT nextval('public.years_id_seq'::regclass);


--
-- TOC entry 5144 (class 0 OID 25177)
-- Dependencies: 217
-- Data for Name: carpets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.carpets (id, item_id, size) FROM stdin;
36	152	4*4 m
\.


--
-- TOC entry 5146 (class 0 OID 25183)
-- Dependencies: 219
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categories (id, name) FROM stdin;
1	Furniture
2	Carpets
3	Fabric
4	Frame Structures
5	Murti Sets
6	Thermocol Materials
7	Stationery
\.


--
-- TOC entry 5148 (class 0 OID 25187)
-- Dependencies: 221
-- Data for Name: design_images; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.design_images (id, event_id, image_url, notes, uploaded_at) FROM stdin;
8	10	/uploads/events/10/design_images/design_images_1.jpg	ucuccii	2025-09-18 12:11:16.753442
9	10	/uploads/events/10/design_images/design_images_2.jpg	ucuccii	2025-09-18 12:11:16.759331
10	10	/uploads/events/10/design_images/design_images_3.jpg	ucuccii	2025-09-18 12:11:16.760324
11	10	/uploads/events/10/design_images/design_images_4.jpg	ucuccii	2025-09-18 12:11:16.760854
12	10	/uploads/events/10/design_images/design_images_5.jpg	ndnd	2025-09-18 14:41:55.431743
\.


--
-- TOC entry 5150 (class 0 OID 25194)
-- Dependencies: 223
-- Data for Name: event_cost_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.event_cost_items (id, event_id, description, amount, document_url, document_type, uploaded_at) FROM stdin;
6	10	gg	2222.00	\N	\N	2025-09-22 15:47:20.06715
\.


--
-- TOC entry 5152 (class 0 OID 25201)
-- Dependencies: 225
-- Data for Name: event_templates; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.event_templates (id, name, created_at) FROM stdin;
12	Hindolaaa	2025-09-18 09:31:39.521986
23	Jal Jhilani	2025-09-19 01:04:23.586188
25	Yuva Mahotsav	2025-09-23 22:40:17.911919
26	Mahapooja	2025-09-23 22:49:14.037642
\.


--
-- TOC entry 5154 (class 0 OID 25206)
-- Dependencies: 227
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.events (id, template_id, year_id, date, location, description, cover_image, created_at) FROM stdin;
10	12	20	2025-09-23	hvcf	ggbn	/uploads/events/10/cover_image_10.jpg	2025-09-18 12:10:56.173998
\.


--
-- TOC entry 5156 (class 0 OID 25213)
-- Dependencies: 229
-- Data for Name: fabric; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.fabric (id, item_id, fabric_type, size) FROM stdin;
22	153	wqeq	0x0 meters
23	155	as	0x0 meters
\.


--
-- TOC entry 5158 (class 0 OID 25217)
-- Dependencies: 231
-- Data for Name: final_decoration_images; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.final_decoration_images (id, event_id, image_url, description, created_at) FROM stdin;
1	10	/uploads/events/10/final_images/final_images_1.pdf	\N	2025-09-18 12:11:48.98696
\.


--
-- TOC entry 5160 (class 0 OID 25224)
-- Dependencies: 233
-- Data for Name: frame_structures; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.frame_structures (id, item_id, frame_type, dimensions) FROM stdin;
\.


--
-- TOC entry 5162 (class 0 OID 25228)
-- Dependencies: 235
-- Data for Name: furniture; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.furniture (id, item_id, dimensions, material) FROM stdin;
\.


--
-- TOC entry 5164 (class 0 OID 25232)
-- Dependencies: 237
-- Data for Name: inventory_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.inventory_items (id, name, category_id, storage_location, notes, created_at, item_image) FROM stdin;
152	sd	2	Basement	Done	2025-09-26 18:05:04.196654	\N
153	ee	3	sfa	afaf	2025-09-26 18:24:42.199113	\N
155	das	3	sd	asd	2025-09-26 18:29:22.54258	\N
\.


--
-- TOC entry 5166 (class 0 OID 25239)
-- Dependencies: 239
-- Data for Name: inventory_stock; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.inventory_stock (id, item_id, quantity_available, total_stock) FROM stdin;
148	152	20.00	20.00
149	153	12.00	12.00
151	155	12.00	12.00
\.


--
-- TOC entry 5168 (class 0 OID 25244)
-- Dependencies: 241
-- Data for Name: material_issuances; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.material_issuances (id, event_id, item_id, quantity_issued, notes, issued_at, transaction_type) FROM stdin;
\.


--
-- TOC entry 5170 (class 0 OID 25252)
-- Dependencies: 243
-- Data for Name: murti_sets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.murti_sets (id, item_id, set_number, material, dimensions) FROM stdin;
\.


--
-- TOC entry 5187 (class 0 OID 33350)
-- Dependencies: 260
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.schema_migrations (id, migration_name, executed_at, checksum) FROM stdin;
1	add_total_stock_column.sql	2025-10-01 23:39:35.543707	eaf6becdd4c50099c70c28ccd4202057ab0d5606fc89234350f6c15928e3cfdb
2	make_fabric_size_nullable.sql	2025-10-01 23:39:35.543707	ce23946a41de5981e7ff5697c552665b5174e6a7897d7223b8881eeffa07518e
3	make_furniture_material_nullable.sql	2025-10-01 23:39:35.543707	3cef8269bf832d82b53edcc801f2d3c6016538950a060c1338616e214748f8ff
4	restore_furniture_material_column.sql	2025-10-01 23:39:35.543707	9607bd47c2ba4a99c2cfa9a581b5758e130cf33901e8bd0559d9be6f999758ab
5	update_fabric_table.sql	2025-10-01 23:39:35.543707	fd2bcefbeb1a3a4b23c1f2281e77699da4fd91f3e2de38387aebcf78100fdd90
6	update_frame_structures_table.sql	2025-10-01 23:39:35.543707	a93cbe556bbe9e0340b2430f838c79f15e92b93776f050427c6dfd59f19656ba
7	update_furniture_table.sql	2025-10-01 23:39:35.543707	01a3470567632e90930b525e765f234e1093a00c2aa2b8cad4830245562a0c14
8	update_thermocol_materials_table.sql	2025-10-01 23:39:35.543707	4841448937427ecd4e6fe3101b598d08b4203948d2df6ea1eb9c197a894f7259
\.


--
-- TOC entry 5172 (class 0 OID 25256)
-- Dependencies: 245
-- Data for Name: stationery; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.stationery (id, item_id, specifications) FROM stdin;
\.


--
-- TOC entry 5174 (class 0 OID 25260)
-- Dependencies: 247
-- Data for Name: thermocol_materials; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.thermocol_materials (id, item_id, thermocol_type, dimensions, density, thickness) FROM stdin;
\.


--
-- TOC entry 5176 (class 0 OID 25264)
-- Dependencies: 249
-- Data for Name: tool_inventory; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tool_inventory (id, tool_id, quantity_available, condition) FROM stdin;
\.


--
-- TOC entry 5178 (class 0 OID 25270)
-- Dependencies: 251
-- Data for Name: tool_issuances; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tool_issuances (id, event_id, tool_id, quantity_issued, condition, notes, issued_at) FROM stdin;
\.


--
-- TOC entry 5180 (class 0 OID 25278)
-- Dependencies: 253
-- Data for Name: tools; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tools (id, name, image_url, notes) FROM stdin;
\.


--
-- TOC entry 5182 (class 0 OID 25284)
-- Dependencies: 255
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, username, password_hash, role, created_at) FROM stdin;
1	admin	$2b$10$GpQ1dGhPgJ4ijENKXp.60e5epXZ2SEtncb2zQRbVJ6CwSaSd6mmAW	admin	2025-09-16 23:46:44.251154
\.


--
-- TOC entry 5184 (class 0 OID 25289)
-- Dependencies: 257
-- Data for Name: years; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.years (id, year_name, created_at, event_template_id) FROM stdin;
20	2025	2025-09-18 09:36:31.774352	12
\.


--
-- TOC entry 5220 (class 0 OID 0)
-- Dependencies: 218
-- Name: carpets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.carpets_id_seq', 37, true);


--
-- TOC entry 5221 (class 0 OID 0)
-- Dependencies: 220
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.categories_id_seq', 13, true);


--
-- TOC entry 5222 (class 0 OID 0)
-- Dependencies: 222
-- Name: design_images_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.design_images_id_seq', 19, true);


--
-- TOC entry 5223 (class 0 OID 0)
-- Dependencies: 224
-- Name: event_cost_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.event_cost_items_id_seq', 10, true);


--
-- TOC entry 5224 (class 0 OID 0)
-- Dependencies: 226
-- Name: event_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.event_templates_id_seq', 27, true);


--
-- TOC entry 5225 (class 0 OID 0)
-- Dependencies: 228
-- Name: events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.events_id_seq', 22, true);


--
-- TOC entry 5226 (class 0 OID 0)
-- Dependencies: 230
-- Name: fabric_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.fabric_id_seq', 23, true);


--
-- TOC entry 5227 (class 0 OID 0)
-- Dependencies: 232
-- Name: final_decoration_images_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.final_decoration_images_id_seq', 3, true);


--
-- TOC entry 5228 (class 0 OID 0)
-- Dependencies: 234
-- Name: frame_structures_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.frame_structures_id_seq', 16, true);


--
-- TOC entry 5229 (class 0 OID 0)
-- Dependencies: 236
-- Name: furniture_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.furniture_id_seq', 25, true);


--
-- TOC entry 5230 (class 0 OID 0)
-- Dependencies: 238
-- Name: inventory_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.inventory_items_id_seq', 155, true);


--
-- TOC entry 5231 (class 0 OID 0)
-- Dependencies: 240
-- Name: inventory_stock_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.inventory_stock_id_seq', 151, true);


--
-- TOC entry 5232 (class 0 OID 0)
-- Dependencies: 242
-- Name: material_issuances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.material_issuances_id_seq', 56, true);


--
-- TOC entry 5233 (class 0 OID 0)
-- Dependencies: 244
-- Name: murti_sets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.murti_sets_id_seq', 15, true);


--
-- TOC entry 5234 (class 0 OID 0)
-- Dependencies: 259
-- Name: schema_migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.schema_migrations_id_seq', 8, true);


--
-- TOC entry 5235 (class 0 OID 0)
-- Dependencies: 246
-- Name: stationery_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.stationery_id_seq', 6, true);


--
-- TOC entry 5236 (class 0 OID 0)
-- Dependencies: 248
-- Name: thermocol_materials_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.thermocol_materials_id_seq', 16, true);


--
-- TOC entry 5237 (class 0 OID 0)
-- Dependencies: 250
-- Name: tool_inventory_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tool_inventory_id_seq', 1, false);


--
-- TOC entry 5238 (class 0 OID 0)
-- Dependencies: 252
-- Name: tool_issuances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tool_issuances_id_seq', 1, false);


--
-- TOC entry 5239 (class 0 OID 0)
-- Dependencies: 254
-- Name: tools_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.tools_id_seq', 1, false);


--
-- TOC entry 5240 (class 0 OID 0)
-- Dependencies: 256
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 1, true);


--
-- TOC entry 5241 (class 0 OID 0)
-- Dependencies: 258
-- Name: years_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.years_id_seq', 40, true);


--
-- TOC entry 4901 (class 2606 OID 25316)
-- Name: carpets carpets_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.carpets
    ADD CONSTRAINT carpets_item_id_key UNIQUE (item_id);


--
-- TOC entry 4903 (class 2606 OID 25318)
-- Name: carpets carpets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.carpets
    ADD CONSTRAINT carpets_pkey PRIMARY KEY (id);


--
-- TOC entry 4905 (class 2606 OID 25320)
-- Name: categories categories_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_name_key UNIQUE (name);


--
-- TOC entry 4907 (class 2606 OID 25322)
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- TOC entry 4909 (class 2606 OID 25324)
-- Name: design_images design_images_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.design_images
    ADD CONSTRAINT design_images_pkey PRIMARY KEY (id);


--
-- TOC entry 4911 (class 2606 OID 25326)
-- Name: event_cost_items event_cost_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_cost_items
    ADD CONSTRAINT event_cost_items_pkey PRIMARY KEY (id);


--
-- TOC entry 4913 (class 2606 OID 25328)
-- Name: event_templates event_templates_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_templates
    ADD CONSTRAINT event_templates_name_key UNIQUE (name);


--
-- TOC entry 4915 (class 2606 OID 25330)
-- Name: event_templates event_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_templates
    ADD CONSTRAINT event_templates_pkey PRIMARY KEY (id);


--
-- TOC entry 4917 (class 2606 OID 25332)
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- TOC entry 4919 (class 2606 OID 25334)
-- Name: fabric fabric_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fabric
    ADD CONSTRAINT fabric_item_id_key UNIQUE (item_id);


--
-- TOC entry 4921 (class 2606 OID 25336)
-- Name: fabric fabric_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fabric
    ADD CONSTRAINT fabric_pkey PRIMARY KEY (id);


--
-- TOC entry 4923 (class 2606 OID 25338)
-- Name: final_decoration_images final_decoration_images_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.final_decoration_images
    ADD CONSTRAINT final_decoration_images_pkey PRIMARY KEY (id);


--
-- TOC entry 4925 (class 2606 OID 25340)
-- Name: frame_structures frame_structures_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.frame_structures
    ADD CONSTRAINT frame_structures_item_id_key UNIQUE (item_id);


--
-- TOC entry 4927 (class 2606 OID 25342)
-- Name: frame_structures frame_structures_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.frame_structures
    ADD CONSTRAINT frame_structures_pkey PRIMARY KEY (id);


--
-- TOC entry 4929 (class 2606 OID 25344)
-- Name: furniture furniture_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.furniture
    ADD CONSTRAINT furniture_item_id_key UNIQUE (item_id);


--
-- TOC entry 4931 (class 2606 OID 25346)
-- Name: furniture furniture_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.furniture
    ADD CONSTRAINT furniture_pkey PRIMARY KEY (id);


--
-- TOC entry 4933 (class 2606 OID 25348)
-- Name: inventory_items inventory_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_pkey PRIMARY KEY (id);


--
-- TOC entry 4935 (class 2606 OID 25350)
-- Name: inventory_stock inventory_stock_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_stock
    ADD CONSTRAINT inventory_stock_item_id_key UNIQUE (item_id);


--
-- TOC entry 4937 (class 2606 OID 25352)
-- Name: inventory_stock inventory_stock_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_stock
    ADD CONSTRAINT inventory_stock_pkey PRIMARY KEY (id);


--
-- TOC entry 4939 (class 2606 OID 25354)
-- Name: material_issuances material_issuances_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material_issuances
    ADD CONSTRAINT material_issuances_pkey PRIMARY KEY (id);


--
-- TOC entry 4941 (class 2606 OID 25356)
-- Name: murti_sets murti_sets_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.murti_sets
    ADD CONSTRAINT murti_sets_item_id_key UNIQUE (item_id);


--
-- TOC entry 4943 (class 2606 OID 25358)
-- Name: murti_sets murti_sets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.murti_sets
    ADD CONSTRAINT murti_sets_pkey PRIMARY KEY (id);


--
-- TOC entry 4976 (class 2606 OID 33358)
-- Name: schema_migrations schema_migrations_migration_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_migration_name_key UNIQUE (migration_name);


--
-- TOC entry 4978 (class 2606 OID 33356)
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (id);


--
-- TOC entry 4945 (class 2606 OID 25360)
-- Name: stationery stationery_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stationery
    ADD CONSTRAINT stationery_item_id_key UNIQUE (item_id);


--
-- TOC entry 4947 (class 2606 OID 25362)
-- Name: stationery stationery_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stationery
    ADD CONSTRAINT stationery_pkey PRIMARY KEY (id);


--
-- TOC entry 4950 (class 2606 OID 25364)
-- Name: thermocol_materials thermocol_materials_item_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thermocol_materials
    ADD CONSTRAINT thermocol_materials_item_id_key UNIQUE (item_id);


--
-- TOC entry 4952 (class 2606 OID 25366)
-- Name: thermocol_materials thermocol_materials_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thermocol_materials
    ADD CONSTRAINT thermocol_materials_pkey PRIMARY KEY (id);


--
-- TOC entry 4954 (class 2606 OID 25368)
-- Name: tool_inventory tool_inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_inventory
    ADD CONSTRAINT tool_inventory_pkey PRIMARY KEY (id);


--
-- TOC entry 4956 (class 2606 OID 25370)
-- Name: tool_inventory tool_inventory_tool_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_inventory
    ADD CONSTRAINT tool_inventory_tool_id_key UNIQUE (tool_id);


--
-- TOC entry 4958 (class 2606 OID 25372)
-- Name: tool_issuances tool_issuances_event_id_tool_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_issuances
    ADD CONSTRAINT tool_issuances_event_id_tool_id_key UNIQUE (event_id, tool_id);


--
-- TOC entry 4960 (class 2606 OID 25374)
-- Name: tool_issuances tool_issuances_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_issuances
    ADD CONSTRAINT tool_issuances_pkey PRIMARY KEY (id);


--
-- TOC entry 4962 (class 2606 OID 25376)
-- Name: tools tools_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tools
    ADD CONSTRAINT tools_name_key UNIQUE (name);


--
-- TOC entry 4964 (class 2606 OID 25378)
-- Name: tools tools_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tools
    ADD CONSTRAINT tools_pkey PRIMARY KEY (id);


--
-- TOC entry 4972 (class 2606 OID 25380)
-- Name: years unique_year_per_template; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.years
    ADD CONSTRAINT unique_year_per_template UNIQUE (year_name, event_template_id);


--
-- TOC entry 4966 (class 2606 OID 25382)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4968 (class 2606 OID 25384)
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- TOC entry 4974 (class 2606 OID 25386)
-- Name: years years_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.years
    ADD CONSTRAINT years_pkey PRIMARY KEY (id);


--
-- TOC entry 4948 (class 1259 OID 25491)
-- Name: idx_thermocol_materials_thickness; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_thermocol_materials_thickness ON public.thermocol_materials USING btree (thickness);


--
-- TOC entry 4969 (class 1259 OID 25387)
-- Name: idx_years_event_template_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_years_event_template_id ON public.years USING btree (event_template_id);


--
-- TOC entry 4970 (class 1259 OID 25388)
-- Name: idx_years_template_year; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_years_template_year ON public.years USING btree (event_template_id, year_name);


--
-- TOC entry 4979 (class 2606 OID 25389)
-- Name: carpets carpets_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.carpets
    ADD CONSTRAINT carpets_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4980 (class 2606 OID 25394)
-- Name: design_images design_images_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.design_images
    ADD CONSTRAINT design_images_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- TOC entry 4981 (class 2606 OID 25399)
-- Name: event_cost_items event_cost_items_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.event_cost_items
    ADD CONSTRAINT event_cost_items_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- TOC entry 4982 (class 2606 OID 25404)
-- Name: events events_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.event_templates(id) ON DELETE CASCADE;


--
-- TOC entry 4983 (class 2606 OID 25409)
-- Name: events events_year_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_year_id_fkey FOREIGN KEY (year_id) REFERENCES public.years(id) ON DELETE CASCADE;


--
-- TOC entry 4984 (class 2606 OID 25414)
-- Name: fabric fabric_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fabric
    ADD CONSTRAINT fabric_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4985 (class 2606 OID 25419)
-- Name: final_decoration_images final_decoration_images_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.final_decoration_images
    ADD CONSTRAINT final_decoration_images_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- TOC entry 4998 (class 2606 OID 25424)
-- Name: years fk_years_event_template; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.years
    ADD CONSTRAINT fk_years_event_template FOREIGN KEY (event_template_id) REFERENCES public.event_templates(id) ON DELETE CASCADE;


--
-- TOC entry 4986 (class 2606 OID 25429)
-- Name: frame_structures frame_structures_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.frame_structures
    ADD CONSTRAINT frame_structures_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4987 (class 2606 OID 25434)
-- Name: furniture furniture_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.furniture
    ADD CONSTRAINT furniture_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4988 (class 2606 OID 25439)
-- Name: inventory_items inventory_items_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_items
    ADD CONSTRAINT inventory_items_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE RESTRICT;


--
-- TOC entry 4989 (class 2606 OID 25444)
-- Name: inventory_stock inventory_stock_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_stock
    ADD CONSTRAINT inventory_stock_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4990 (class 2606 OID 25449)
-- Name: material_issuances material_issuances_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material_issuances
    ADD CONSTRAINT material_issuances_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- TOC entry 4991 (class 2606 OID 25454)
-- Name: material_issuances material_issuances_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.material_issuances
    ADD CONSTRAINT material_issuances_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4992 (class 2606 OID 25459)
-- Name: murti_sets murti_sets_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.murti_sets
    ADD CONSTRAINT murti_sets_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4993 (class 2606 OID 25464)
-- Name: stationery stationery_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stationery
    ADD CONSTRAINT stationery_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4994 (class 2606 OID 25469)
-- Name: thermocol_materials thermocol_materials_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.thermocol_materials
    ADD CONSTRAINT thermocol_materials_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.inventory_items(id) ON DELETE CASCADE;


--
-- TOC entry 4995 (class 2606 OID 25474)
-- Name: tool_inventory tool_inventory_tool_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_inventory
    ADD CONSTRAINT tool_inventory_tool_id_fkey FOREIGN KEY (tool_id) REFERENCES public.tools(id) ON DELETE CASCADE;


--
-- TOC entry 4996 (class 2606 OID 25479)
-- Name: tool_issuances tool_issuances_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_issuances
    ADD CONSTRAINT tool_issuances_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- TOC entry 4997 (class 2606 OID 25484)
-- Name: tool_issuances tool_issuances_tool_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tool_issuances
    ADD CONSTRAINT tool_issuances_tool_id_fkey FOREIGN KEY (tool_id) REFERENCES public.tools(id) ON DELETE CASCADE;


-- Completed on 2025-10-02 01:00:05

--
-- PostgreSQL database dump complete
--

