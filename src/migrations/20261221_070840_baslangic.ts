import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_announcements_category" AS ENUM('duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet');
  CREATE TYPE "public"."enum_announcements_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_announcements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_announcements_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__announcements_v_version_category" AS ENUM('duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet');
  CREATE TYPE "public"."enum__announcements_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__announcements_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__announcements_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__announcements_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_lessons_exceptions_status" AS ENUM('cancelled', 'moved');
  CREATE TYPE "public"."enum_lessons_type" AS ENUM('umumi', 'mahalle', 'genclik', 'kuran');
  CREATE TYPE "public"."enum_lessons_period" AS ENUM('haftalik', 'aylik', 'donemlik');
  CREATE TYPE "public"."enum_lessons_day" AS ENUM('pzt', 'sal', 'car', 'per', 'cum', 'cmt', 'paz');
  CREATE TYPE "public"."enum_lessons_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_lessons_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_lessons_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__lessons_v_version_exceptions_status" AS ENUM('cancelled', 'moved');
  CREATE TYPE "public"."enum__lessons_v_version_type" AS ENUM('umumi', 'mahalle', 'genclik', 'kuran');
  CREATE TYPE "public"."enum__lessons_v_version_period" AS ENUM('haftalik', 'aylik', 'donemlik');
  CREATE TYPE "public"."enum__lessons_v_version_day" AS ENUM('pzt', 'sal', 'car', 'per', 'cum', 'cmt', 'paz');
  CREATE TYPE "public"."enum__lessons_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__lessons_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__lessons_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__lessons_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_calendar_notes_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_calendar_notes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__calendar_notes_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__calendar_notes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__calendar_notes_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_pages_blocks_page_hero_background" AS ENUM('pattern', 'photo');
  CREATE TYPE "public"."enum_pages_blocks_image_text_image_side" AS ENUM('start', 'end');
  CREATE TYPE "public"."enum_pages_blocks_call_to_action_action" AS ENUM('whatsapp', 'phone', 'link');
  CREATE TYPE "public"."enum_pages_blocks_lesson_list_type" AS ENUM('umumi', 'mahalle', 'genclik', 'kuran');
  CREATE TYPE "public"."enum_pages_blocks_lesson_list_period" AS ENUM('haftalik', 'aylik', 'donemlik');
  CREATE TYPE "public"."enum_pages_blocks_announcement_list_category" AS ENUM('duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet');
  CREATE TYPE "public"."enum_pages_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__pages_v_blocks_page_hero_background" AS ENUM('pattern', 'photo');
  CREATE TYPE "public"."enum__pages_v_blocks_image_text_image_side" AS ENUM('start', 'end');
  CREATE TYPE "public"."enum__pages_v_blocks_call_to_action_action" AS ENUM('whatsapp', 'phone', 'link');
  CREATE TYPE "public"."enum__pages_v_blocks_lesson_list_type" AS ENUM('umumi', 'mahalle', 'genclik', 'kuran');
  CREATE TYPE "public"."enum__pages_v_blocks_lesson_list_period" AS ENUM('haftalik', 'aylik', 'donemlik');
  CREATE TYPE "public"."enum__pages_v_blocks_announcement_list_category" AS ENUM('duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet');
  CREATE TYPE "public"."enum__pages_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__pages_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_daily_quotes_kind" AS ENUM('ayet', 'hadis', 'vecize');
  CREATE TYPE "public"."enum_daily_quotes_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_daily_quotes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__daily_quotes_v_version_kind" AS ENUM('ayet', 'hadis', 'vecize');
  CREATE TYPE "public"."enum__daily_quotes_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__daily_quotes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__daily_quotes_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_works_kind" AS ENUM('eser', 'baslangic');
  CREATE TYPE "public"."enum_works_audience_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum_works_cover_color" AS ENUM('c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9');
  CREATE TYPE "public"."enum_works_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_works_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_works_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__works_v_version_kind" AS ENUM('eser', 'baslangic');
  CREATE TYPE "public"."enum__works_v_version_audience_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum__works_v_version_cover_color" AS ENUM('c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9');
  CREATE TYPE "public"."enum__works_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__works_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__works_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__works_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_madrasas_district" AS ENUM('akcadag', 'arapgir', 'arguvan', 'battalgazi', 'darende', 'dogansehir', 'doganyol', 'hekimhan', 'kale', 'kuluncak', 'puturge', 'yazihan', 'yesilyurt');
  CREATE TYPE "public"."enum_madrasas_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_madrasas_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_madrasas_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__madrasas_v_version_district" AS ENUM('akcadag', 'arapgir', 'arguvan', 'battalgazi', 'darende', 'dogansehir', 'doganyol', 'hekimhan', 'kale', 'kuluncak', 'puturge', 'yazihan', 'yesilyurt');
  CREATE TYPE "public"."enum__madrasas_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__madrasas_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__madrasas_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__madrasas_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_registration_programs_key" AS ENUM('kuran', 'universite', 'lise');
  CREATE TYPE "public"."enum_registration_programs_kayit_durumu" AS ENUM('open', 'closed');
  CREATE TYPE "public"."enum_registration_programs_status_tone" AS ENUM('green', 'warm');
  CREATE TYPE "public"."enum_registration_programs_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_registration_programs_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__registration_programs_v_version_key" AS ENUM('kuran', 'universite', 'lise');
  CREATE TYPE "public"."enum__registration_programs_v_version_status_tone" AS ENUM('green', 'warm');
  CREATE TYPE "public"."enum__registration_programs_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__registration_programs_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__registration_programs_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_contact_points_regions" AS ENUM('merkez', 'darende', 'akcadag', 'dogansehir', 'hekimhan', 'diger');
  CREATE TYPE "public"."enum_contact_points_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_contact_points_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__contact_points_v_version_regions" AS ENUM('merkez', 'darende', 'akcadag', 'dogansehir', 'hekimhan', 'diger');
  CREATE TYPE "public"."enum__contact_points_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__contact_points_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__contact_points_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_board_members_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_board_members_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__board_members_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__board_members_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__board_members_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_ui_texts_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_ui_texts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__ui_texts_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__ui_texts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__ui_texts_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_users_languages" AS ENUM('en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor', 'translator');
  CREATE TYPE "public"."enum_audit_logs_action" AS ENUM('create', 'update', 'publish', 'unpublish', 'schedule', 'restoreVersion', 'trash', 'restore', 'delete', 'emergencyRemove');
  CREATE TYPE "public"."enum_audit_logs_entity_type" AS ENUM('collection', 'global');
  CREATE TYPE "public"."enum_site_checks_findings_level" AS ENUM('error', 'warning', 'info');
  CREATE TYPE "public"."enum_site_checks_result" AS ENUM('clean', 'warning', 'error');
  CREATE TYPE "public"."enum_prayer_times_place" AS ENUM('merkez', 'akcadag', 'arapgir', 'arguvan', 'darende', 'dogansehir', 'doganyol', 'hekimhan', 'kale', 'kuluncak', 'puturge', 'yazihan');
  CREATE TYPE "public"."enum_prayer_times_source" AS ENUM('diyanet', 'aladhan');
  CREATE TYPE "public"."enum_push_subscriptions_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'bildirimGonder', 'namazVakitleri', 'siteDenetimi', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'bildirimGonder', 'namazVakitleri', 'siteDenetimi', 'schedulePublish');
  CREATE TYPE "public"."enum_site_settings_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_site_settings_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_site_settings_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__site_settings_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__site_settings_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_settings_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__site_settings_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_appearance_home_sections_section" AS ENUM('risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize');
  CREATE TYPE "public"."enum_appearance_theme" AS ENUM('zumrut', 'lacivert', 'komur');
  CREATE TYPE "public"."enum_appearance_hero_tone" AS ENUM('gunbatimi', 'mavisaat');
  CREATE TYPE "public"."enum_appearance_hero_position" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_hakkinda_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_programlar_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_medreseler_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_kayit_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_risale_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_dersler_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_film_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_bant_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_yuva_kayitcta_konum" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum_appearance_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_appearance_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_appearance_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__appearance_v_version_home_sections_section" AS ENUM('risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize');
  CREATE TYPE "public"."enum__appearance_v_version_theme" AS ENUM('zumrut', 'lacivert', 'komur');
  CREATE TYPE "public"."enum__appearance_v_version_hero_tone" AS ENUM('gunbatimi', 'mavisaat');
  CREATE TYPE "public"."enum__appearance_v_version_hero_position" AS ENUM('tasarim', 'odak');
  CREATE TYPE "public"."enum__appearance_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__appearance_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__appearance_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__appearance_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_admin_settings_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_admin_settings_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_admin_settings_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__admin_settings_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__admin_settings_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__admin_settings_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__admin_settings_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_about_page_principles_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum_about_page_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_about_page_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_about_page_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__about_page_v_version_principles_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum__about_page_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__about_page_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__about_page_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__about_page_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum_risale_page_facts_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum_risale_page_topics_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum_risale_page_history_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum_risale_page_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum_risale_page_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_risale_page_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TYPE "public"."enum__risale_page_v_version_facts_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum__risale_page_v_version_topics_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum__risale_page_v_version_history_icon" AS ENUM('book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe');
  CREATE TYPE "public"."enum__risale_page_v_version_review_status" AS ENUM('temiz', 'uyari', 'engel');
  CREATE TYPE "public"."enum__risale_page_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__risale_page_v_published_locale" AS ENUM('tr', 'en', 'ar', 'ku', 'zza');
  CREATE TYPE "public"."enum__risale_page_v_version_translation_status" AS ENUM('eksik', 'taslak', 'tamam');
  CREATE TABLE "announcements_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"slug" varchar
  );
  
  CREATE TABLE "announcements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"category" "enum_announcements_category" DEFAULT 'duyuru',
  	"published_at" timestamp(3) with time zone,
  	"cover_image_id" integer,
  	"pinned" boolean DEFAULT false,
  	"summary_deadline" timestamp(3) with time zone,
  	"summary_phone" varchar,
  	"program_id" integer,
  	"madrasa_id" integer,
  	"send_notification" boolean DEFAULT false,
  	"notification_sent_at" timestamp(3) with time zone,
  	"slug" varchar,
  	"review_status" "enum_announcements_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_announcements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "announcements_locales" (
  	"title" varchar,
  	"excerpt" varchar,
  	"content" jsonb,
  	"summary_term" varchar,
  	"summary_place" varchar,
  	"translation_status" "enum_announcements_translation_status" DEFAULT 'eksik',
  	"search_text" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "announcements_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_announcements_v_version_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_announcements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_category" "enum__announcements_v_version_category" DEFAULT 'duyuru',
  	"version_published_at" timestamp(3) with time zone,
  	"version_cover_image_id" integer,
  	"version_pinned" boolean DEFAULT false,
  	"version_summary_deadline" timestamp(3) with time zone,
  	"version_summary_phone" varchar,
  	"version_program_id" integer,
  	"version_madrasa_id" integer,
  	"version_send_notification" boolean DEFAULT false,
  	"version_notification_sent_at" timestamp(3) with time zone,
  	"version_slug" varchar,
  	"version_review_status" "enum__announcements_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__announcements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__announcements_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_announcements_v_locales" (
  	"version_title" varchar,
  	"version_excerpt" varchar,
  	"version_content" jsonb,
  	"version_summary_term" varchar,
  	"version_summary_place" varchar,
  	"version_translation_status" "enum__announcements_v_version_translation_status" DEFAULT 'eksik',
  	"version_search_text" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_announcements_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "lessons_exceptions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone,
  	"status" "enum_lessons_exceptions_status",
  	"new_date" timestamp(3) with time zone,
  	"new_time" varchar
  );
  
  CREATE TABLE "lessons_exceptions_locales" (
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"slug" varchar
  );
  
  CREATE TABLE "lessons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_lessons_type",
  	"period" "enum_lessons_period" DEFAULT 'haftalik',
  	"day" "enum_lessons_day",
  	"time" varchar,
  	"date" timestamp(3) with time zone,
  	"start_date" timestamp(3) with time zone,
  	"end_date" timestamp(3) with time zone,
  	"madrasa_id" integer,
  	"teacher" varchar,
  	"image_id" integer,
  	"featured_event" boolean DEFAULT false,
  	"active" boolean DEFAULT true,
  	"slug" varchar,
  	"review_status" "enum_lessons_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_lessons_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "lessons_locales" (
  	"title" varchar,
  	"time_text" varchar,
  	"duration_text" varchar,
  	"place_text" varchar,
  	"book" varchar,
  	"translation_status" "enum_lessons_translation_status" DEFAULT 'eksik',
  	"search_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_lessons_v_version_exceptions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone,
  	"status" "enum__lessons_v_version_exceptions_status",
  	"new_date" timestamp(3) with time zone,
  	"new_time" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_lessons_v_version_exceptions_locales" (
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_lessons_v_version_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_lessons_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_type" "enum__lessons_v_version_type",
  	"version_period" "enum__lessons_v_version_period" DEFAULT 'haftalik',
  	"version_day" "enum__lessons_v_version_day",
  	"version_time" varchar,
  	"version_date" timestamp(3) with time zone,
  	"version_start_date" timestamp(3) with time zone,
  	"version_end_date" timestamp(3) with time zone,
  	"version_madrasa_id" integer,
  	"version_teacher" varchar,
  	"version_image_id" integer,
  	"version_featured_event" boolean DEFAULT false,
  	"version_active" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_review_status" "enum__lessons_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__lessons_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__lessons_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_lessons_v_locales" (
  	"version_title" varchar,
  	"version_time_text" varchar,
  	"version_duration_text" varchar,
  	"version_place_text" varchar,
  	"version_book" varchar,
  	"version_translation_status" "enum__lessons_v_version_translation_status" DEFAULT 'eksik',
  	"version_search_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "calendar_notes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone,
  	"seed_key" varchar,
  	"review_status" "enum_calendar_notes_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_calendar_notes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "calendar_notes_locales" (
  	"title" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_calendar_notes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_date" timestamp(3) with time zone,
  	"version_seed_key" varchar,
  	"version_review_status" "enum__calendar_notes_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__calendar_notes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__calendar_notes_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_calendar_notes_v_locales" (
  	"version_title" varchar,
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "pages_blocks_page_hero_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"href" varchar
  );
  
  CREATE TABLE "pages_blocks_page_hero_buttons_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_page_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"background" "enum_pages_blocks_page_hero_background" DEFAULT 'pattern',
  	"image_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_page_hero_locales" (
  	"eyebrow" varchar,
  	"title" varchar,
  	"lead" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_rich_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_rich_text_locales" (
  	"content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"image_side" "enum_pages_blocks_image_text_image_side" DEFAULT 'end',
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_image_text_locales" (
  	"title" varchar,
  	"content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"href" varchar
  );
  
  CREATE TABLE "pages_blocks_cards_items_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_cards_locales" (
  	"title" varchar,
  	"lead" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_steps_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages_blocks_steps_items_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_steps_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages_blocks_faq_items_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_faq_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_call_to_action" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"action" "enum_pages_blocks_call_to_action_action" DEFAULT 'whatsapp',
  	"href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_call_to_action_locales" (
  	"title" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_quote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_quote_locales" (
  	"text" varchar,
  	"source" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_contact_box" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_contact_box_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_lesson_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "enum_pages_blocks_lesson_list_type",
  	"period" "enum_pages_blocks_lesson_list_period",
  	"limit" numeric DEFAULT 3,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_lesson_list_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_blocks_announcement_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category" "enum_pages_blocks_announcement_list_category",
  	"limit" numeric DEFAULT 4,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_announcement_list_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "pages_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"slug" varchar
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"review_status" "enum_pages_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pages_locales" (
  	"title" varchar,
  	"translation_status" "enum_pages_translation_status" DEFAULT 'eksik',
  	"search_text" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_page_hero_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_page_hero_buttons_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_page_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"background" "enum__pages_v_blocks_page_hero_background" DEFAULT 'pattern',
  	"image_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_page_hero_locales" (
  	"eyebrow" varchar,
  	"title" varchar,
  	"lead" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_rich_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_rich_text_locales" (
  	"content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"image_side" "enum__pages_v_blocks_image_text_image_side" DEFAULT 'end',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_image_text_locales" (
  	"title" varchar,
  	"content" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_cards_items_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_cards_locales" (
  	"title" varchar,
  	"lead" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_steps_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_steps_items_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_steps_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_faq_items_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_faq_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_call_to_action" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" "enum__pages_v_blocks_call_to_action_action" DEFAULT 'whatsapp',
  	"href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_call_to_action_locales" (
  	"title" varchar,
  	"text" varchar,
  	"button_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_quote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_quote_locales" (
  	"text" varchar,
  	"source" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_contact_box" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_contact_box_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_lesson_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum__pages_v_blocks_lesson_list_type",
  	"period" "enum__pages_v_blocks_lesson_list_period",
  	"limit" numeric DEFAULT 3,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_lesson_list_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_blocks_announcement_list" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"category" "enum__pages_v_blocks_announcement_list_category",
  	"limit" numeric DEFAULT 4,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_announcement_list_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_version_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_review_status" "enum__pages_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__pages_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_pages_v_locales" (
  	"version_title" varchar,
  	"version_translation_status" "enum__pages_v_version_translation_status" DEFAULT 'eksik',
  	"version_search_text" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "daily_quotes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_daily_quotes_kind",
  	"arabic_text" varchar,
  	"translation_source" varchar,
  	"date" timestamp(3) with time zone,
  	"show_in_hero" boolean DEFAULT false,
  	"seed_key" varchar,
  	"review_status" "enum_daily_quotes_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_daily_quotes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "daily_quotes_locales" (
  	"text" varchar,
  	"source" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_daily_quotes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_kind" "enum__daily_quotes_v_version_kind",
  	"version_arabic_text" varchar,
  	"version_translation_source" varchar,
  	"version_date" timestamp(3) with time zone,
  	"version_show_in_hero" boolean DEFAULT false,
  	"version_seed_key" varchar,
  	"version_review_status" "enum__daily_quotes_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__daily_quotes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__daily_quotes_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_daily_quotes_v_locales" (
  	"version_text" varchar,
  	"version_source" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "works" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_works_kind" DEFAULT 'eser',
  	"audience_icon" "enum_works_audience_icon",
  	"cover_color" "enum_works_cover_color" DEFAULT 'c1',
  	"highlight" boolean DEFAULT false,
  	"show_on_home" boolean DEFAULT false,
  	"order" numeric,
  	"seed_key" varchar,
  	"review_status" "enum_works_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_works_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "works_locales" (
  	"name" varchar,
  	"place_in_collection" varchar,
  	"description" varchar,
  	"audience" varchar,
  	"translation_status" "enum_works_translation_status" DEFAULT 'eksik',
  	"search_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_works_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_kind" "enum__works_v_version_kind" DEFAULT 'eser',
  	"version_audience_icon" "enum__works_v_version_audience_icon",
  	"version_cover_color" "enum__works_v_version_cover_color" DEFAULT 'c1',
  	"version_highlight" boolean DEFAULT false,
  	"version_show_on_home" boolean DEFAULT false,
  	"version_order" numeric,
  	"version_seed_key" varchar,
  	"version_review_status" "enum__works_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__works_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__works_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_works_v_locales" (
  	"version_name" varchar,
  	"version_place_in_collection" varchar,
  	"version_description" varchar,
  	"version_audience" varchar,
  	"version_translation_status" "enum__works_v_version_translation_status" DEFAULT 'eksik',
  	"version_search_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "madrasas_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "madrasas_services_locales" (
  	"name" varchar,
  	"time" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "madrasas_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"slug" varchar
  );
  
  CREATE TABLE "madrasas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"district" "enum_madrasas_district",
  	"neighborhood" varchar,
  	"location_lat" numeric,
  	"location_lng" numeric,
  	"contact_name" varchar,
  	"contact_consent" boolean DEFAULT false,
  	"phone" varchar,
  	"whatsapp" varchar,
  	"order" numeric,
  	"slug" varchar,
  	"review_status" "enum_madrasas_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_madrasas_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "madrasas_locales" (
  	"name" varchar,
  	"about" varchar,
  	"card_tag" varchar,
  	"card_time" varchar,
  	"visiting_hours" varchar,
  	"translation_status" "enum_madrasas_translation_status" DEFAULT 'eksik',
  	"search_text" varchar,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "madrasas_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_madrasas_v_version_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_madrasas_v_version_services_locales" (
  	"name" varchar,
  	"time" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_madrasas_v_version_previous_slugs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_madrasas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_district" "enum__madrasas_v_version_district",
  	"version_neighborhood" varchar,
  	"version_location_lat" numeric,
  	"version_location_lng" numeric,
  	"version_contact_name" varchar,
  	"version_contact_consent" boolean DEFAULT false,
  	"version_phone" varchar,
  	"version_whatsapp" varchar,
  	"version_order" numeric,
  	"version_slug" varchar,
  	"version_review_status" "enum__madrasas_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__madrasas_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__madrasas_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_madrasas_v_locales" (
  	"version_name" varchar,
  	"version_about" varchar,
  	"version_card_tag" varchar,
  	"version_card_time" varchar,
  	"version_visiting_hours" varchar,
  	"version_translation_status" "enum__madrasas_v_version_translation_status" DEFAULT 'eksik',
  	"version_search_text" varchar,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_madrasas_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "registration_programs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" "enum_registration_programs_key",
  	"status" "enum_registration_programs_kayit_durumu" DEFAULT 'open',
  	"status_tone" "enum_registration_programs_status_tone" DEFAULT 'green',
  	"deadline" timestamp(3) with time zone,
  	"image_id" integer,
  	"show_housing_item" boolean DEFAULT false,
  	"show_parent_item" boolean DEFAULT false,
  	"default_contact_id" integer,
  	"order" numeric,
  	"review_status" "enum_registration_programs_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_registration_programs_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "registration_programs_locales" (
  	"tab_label" varchar,
  	"title" varchar,
  	"subtitle" varchar,
  	"status_text" varchar,
  	"stamp" varchar,
  	"registration_note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_registration_programs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_key" "enum__registration_programs_v_version_key",
  	"version_status" "enum_registration_programs_kayit_durumu" DEFAULT 'open',
  	"version_status_tone" "enum__registration_programs_v_version_status_tone" DEFAULT 'green',
  	"version_deadline" timestamp(3) with time zone,
  	"version_image_id" integer,
  	"version_show_housing_item" boolean DEFAULT false,
  	"version_show_parent_item" boolean DEFAULT false,
  	"version_default_contact_id" integer,
  	"version_order" numeric,
  	"version_review_status" "enum__registration_programs_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__registration_programs_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__registration_programs_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_registration_programs_v_locales" (
  	"version_tab_label" varchar,
  	"version_title" varchar,
  	"version_subtitle" varchar,
  	"version_status_text" varchar,
  	"version_stamp" varchar,
  	"version_registration_note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "contact_points_regions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_contact_points_regions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "contact_points" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_name" varchar,
  	"publish_consent" boolean DEFAULT false,
  	"phone" varchar,
  	"whatsapp" varchar,
  	"order" numeric,
  	"seed_key" varchar,
  	"review_status" "enum_contact_points_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_contact_points_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "contact_points_locales" (
  	"role" varchar,
  	"area_text" varchar,
  	"hours" varchar,
  	"message_template" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "contact_points_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"registration_programs_id" integer
  );
  
  CREATE TABLE "_contact_points_v_version_regions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__contact_points_v_version_regions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_contact_points_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_person_name" varchar,
  	"version_publish_consent" boolean DEFAULT false,
  	"version_phone" varchar,
  	"version_whatsapp" varchar,
  	"version_order" numeric,
  	"version_seed_key" varchar,
  	"version_review_status" "enum__contact_points_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__contact_points_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__contact_points_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_contact_points_v_locales" (
  	"version_role" varchar,
  	"version_area_text" varchar,
  	"version_hours" varchar,
  	"version_message_template" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_contact_points_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"registration_programs_id" integer
  );
  
  CREATE TABLE "board_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"photo_id" integer,
  	"order" numeric,
  	"seed_key" varchar,
  	"review_status" "enum_board_members_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_board_members_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "board_members_locales" (
  	"role" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_board_members_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_photo_id" integer,
  	"version_order" numeric,
  	"version_seed_key" varchar,
  	"version_review_status" "enum__board_members_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__board_members_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__board_members_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_board_members_v_locales" (
  	"version_role" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"decorative" boolean DEFAULT false,
  	"credit" varchar,
  	"rules_confirmed" boolean DEFAULT false,
  	"luminance_start" numeric,
  	"luminance_end" numeric,
  	"blur_data_u_r_l" varchar,
  	"seed_key" varchar,
  	"package_default" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_wide_url" varchar,
  	"sizes_wide_width" numeric,
  	"sizes_wide_height" numeric,
  	"sizes_wide_mime_type" varchar,
  	"sizes_wide_filesize" numeric,
  	"sizes_wide_filename" varchar,
  	"sizes_og_url" varchar,
  	"sizes_og_width" numeric,
  	"sizes_og_height" numeric,
  	"sizes_og_mime_type" varchar,
  	"sizes_og_filesize" numeric,
  	"sizes_og_filename" varchar
  );
  
  CREATE TABLE "media_locales" (
  	"alt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "ui_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"note" varchar,
  	"review_status" "enum_ui_texts_review_status",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_ui_texts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "ui_texts_locales" (
  	"value" varchar,
  	"default_at_save" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_ui_texts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_key" varchar,
  	"version_note" varchar,
  	"version_review_status" "enum__ui_texts_v_version_review_status",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__ui_texts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__ui_texts_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_ui_texts_v_locales" (
  	"version_value" varchar,
  	"version_default_at_save" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "users_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_users_role" DEFAULT 'editor' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "audit_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"action" "enum_audit_logs_action" NOT NULL,
  	"entity_type" "enum_audit_logs_entity_type" DEFAULT 'collection',
  	"entity" varchar NOT NULL,
  	"doc_id" varchar,
  	"doc_title" varchar,
  	"locale" varchar,
  	"changed_fields" jsonb,
  	"user_id" integer,
  	"user_name" varchar,
  	"version_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_checks_findings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"check" varchar NOT NULL,
  	"level" "enum_site_checks_findings_level" NOT NULL,
  	"message" varchar NOT NULL,
  	"url" varchar,
  	"fix" varchar,
  	"admin_url" varchar
  );
  
  CREATE TABLE "site_checks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"started_at" timestamp(3) with time zone NOT NULL,
  	"finished_at" timestamp(3) with time zone,
  	"result" "enum_site_checks_result" NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prayer_times" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"place" "enum_prayer_times_place" NOT NULL,
  	"date" varchar NOT NULL,
  	"imsak" varchar NOT NULL,
  	"gunes" varchar NOT NULL,
  	"ogle" varchar NOT NULL,
  	"ikindi" varchar NOT NULL,
  	"aksam" varchar NOT NULL,
  	"yatsi" varchar NOT NULL,
  	"source" "enum_prayer_times_source" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "push_subscriptions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"endpoint" varchar NOT NULL,
  	"keys" jsonb NOT NULL,
  	"locale" "enum_push_subscriptions_locale" DEFAULT 'tr',
  	"failures" numeric DEFAULT 0,
  	"last_success_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"executed_at" timestamp(3) with time zone NOT NULL,
  	"completed_at" timestamp(3) with time zone NOT NULL,
  	"task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
  	"task_i_d" varchar NOT NULL,
  	"input" jsonb,
  	"output" jsonb,
  	"state" "enum_payload_jobs_log_state" NOT NULL,
  	"error" jsonb
  );
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"meta" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"announcements_id" integer,
  	"lessons_id" integer,
  	"calendar_notes_id" integer,
  	"pages_id" integer,
  	"daily_quotes_id" integer,
  	"works_id" integer,
  	"madrasas_id" integer,
  	"registration_programs_id" integer,
  	"contact_points_id" integer,
  	"board_members_id" integer,
  	"media_id" integer,
  	"ui_texts_id" integer,
  	"users_id" integer,
  	"prayer_times_id" integer,
  	"push_subscriptions_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings_visiting_hours" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "site_settings_visiting_hours_locales" (
  	"label" varchar,
  	"hours" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "site_settings_faq_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"contact_phone" varchar,
  	"contact_whatsapp" varchar,
  	"contact_email" varchar,
  	"headquarters_id" integer,
  	"social_youtube" varchar,
  	"social_instagram" varchar,
  	"social_x" varchar,
  	"social_facebook" varchar,
  	"whatsapp_channel" varchar,
  	"top_strip_active" boolean DEFAULT false,
  	"top_strip_link" varchar,
  	"top_strip_end_date" timestamp(3) with time zone,
  	"promo_video" varchar,
  	"education_term" varchar,
  	"review_status" "enum_site_settings_review_status",
  	"_status" "enum_site_settings_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_settings_locales" (
  	"top_strip_text" varchar,
  	"top_strip_link_text" varchar,
  	"meta_description" varchar,
  	"translation_status" "enum_site_settings_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_settings_v_version_visiting_hours" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_settings_v_version_visiting_hours_locales" (
  	"label" varchar,
  	"hours" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_settings_v_version_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_settings_v_version_faq_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_contact_phone" varchar,
  	"version_contact_whatsapp" varchar,
  	"version_contact_email" varchar,
  	"version_headquarters_id" integer,
  	"version_social_youtube" varchar,
  	"version_social_instagram" varchar,
  	"version_social_x" varchar,
  	"version_social_facebook" varchar,
  	"version_whatsapp_channel" varchar,
  	"version_top_strip_active" boolean DEFAULT false,
  	"version_top_strip_link" varchar,
  	"version_top_strip_end_date" timestamp(3) with time zone,
  	"version_promo_video" varchar,
  	"version_education_term" varchar,
  	"version_review_status" "enum__site_settings_v_version_review_status",
  	"version__status" "enum__site_settings_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__site_settings_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_site_settings_v_locales" (
  	"version_top_strip_text" varchar,
  	"version_top_strip_link_text" varchar,
  	"version_meta_description" varchar,
  	"version_translation_status" "enum__site_settings_v_version_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "appearance_home_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"section" "enum_appearance_home_sections_section",
  	"visible" boolean DEFAULT true
  );
  
  CREATE TABLE "appearance_footer_links_about" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"href" varchar
  );
  
  CREATE TABLE "appearance_footer_links_about_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "appearance_footer_links_programs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"href" varchar
  );
  
  CREATE TABLE "appearance_footer_links_programs_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "appearance" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"show_brand_text" boolean DEFAULT true,
  	"app_icon_id" integer,
  	"share_image_id" integer,
  	"theme" "enum_appearance_theme" DEFAULT 'zumrut',
  	"hero_tone" "enum_appearance_hero_tone" DEFAULT 'gunbatimi',
  	"hero_image_id" integer,
  	"hero_position" "enum_appearance_hero_position" DEFAULT 'tasarim',
  	"hero_overlay" numeric DEFAULT 60,
  	"page_images_about_hero_image_id" integer,
  	"page_images_about_hero_position" "enum_yuva_hakkinda_konum" DEFAULT 'tasarim',
  	"page_images_programs_hero_image_id" integer,
  	"page_images_programs_hero_position" "enum_yuva_programlar_konum" DEFAULT 'tasarim',
  	"page_images_madrasas_hero_image_id" integer,
  	"page_images_madrasas_hero_position" "enum_yuva_medreseler_konum" DEFAULT 'tasarim',
  	"page_images_registration_hero_image_id" integer,
  	"page_images_registration_hero_position" "enum_yuva_kayit_konum" DEFAULT 'tasarim',
  	"page_images_risale_image_image_id" integer,
  	"page_images_risale_image_position" "enum_yuva_risale_konum" DEFAULT 'tasarim',
  	"page_images_home_lessons_image_image_id" integer,
  	"page_images_home_lessons_image_position" "enum_yuva_dersler_konum" DEFAULT 'tasarim',
  	"page_images_film_image_image_id" integer,
  	"page_images_film_image_position" "enum_yuva_film_konum" DEFAULT 'tasarim',
  	"page_images_band_image_image_id" integer,
  	"page_images_band_image_position" "enum_yuva_bant_konum" DEFAULT 'tasarim',
  	"page_images_registration_cta_image_image_id" integer,
  	"page_images_registration_cta_image_position" "enum_yuva_kayitcta_konum" DEFAULT 'tasarim',
  	"review_status" "enum_appearance_review_status",
  	"_status" "enum_appearance_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "appearance_locales" (
  	"translation_status" "enum_appearance_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_appearance_v_version_home_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"section" "enum__appearance_v_version_home_sections_section",
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_footer_links_about" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_footer_links_about_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_appearance_v_version_footer_links_programs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_appearance_v_version_footer_links_programs_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_appearance_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_logo_id" integer,
  	"version_show_brand_text" boolean DEFAULT true,
  	"version_app_icon_id" integer,
  	"version_share_image_id" integer,
  	"version_theme" "enum__appearance_v_version_theme" DEFAULT 'zumrut',
  	"version_hero_tone" "enum__appearance_v_version_hero_tone" DEFAULT 'gunbatimi',
  	"version_hero_image_id" integer,
  	"version_hero_position" "enum__appearance_v_version_hero_position" DEFAULT 'tasarim',
  	"version_hero_overlay" numeric DEFAULT 60,
  	"version_page_images_about_hero_image_id" integer,
  	"version_page_images_about_hero_position" "enum_yuva_hakkinda_konum" DEFAULT 'tasarim',
  	"version_page_images_programs_hero_image_id" integer,
  	"version_page_images_programs_hero_position" "enum_yuva_programlar_konum" DEFAULT 'tasarim',
  	"version_page_images_madrasas_hero_image_id" integer,
  	"version_page_images_madrasas_hero_position" "enum_yuva_medreseler_konum" DEFAULT 'tasarim',
  	"version_page_images_registration_hero_image_id" integer,
  	"version_page_images_registration_hero_position" "enum_yuva_kayit_konum" DEFAULT 'tasarim',
  	"version_page_images_risale_image_image_id" integer,
  	"version_page_images_risale_image_position" "enum_yuva_risale_konum" DEFAULT 'tasarim',
  	"version_page_images_home_lessons_image_image_id" integer,
  	"version_page_images_home_lessons_image_position" "enum_yuva_dersler_konum" DEFAULT 'tasarim',
  	"version_page_images_film_image_image_id" integer,
  	"version_page_images_film_image_position" "enum_yuva_film_konum" DEFAULT 'tasarim',
  	"version_page_images_band_image_image_id" integer,
  	"version_page_images_band_image_position" "enum_yuva_bant_konum" DEFAULT 'tasarim',
  	"version_page_images_registration_cta_image_image_id" integer,
  	"version_page_images_registration_cta_image_position" "enum_yuva_kayitcta_konum" DEFAULT 'tasarim',
  	"version_review_status" "enum__appearance_v_version_review_status",
  	"version__status" "enum__appearance_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__appearance_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_appearance_v_locales" (
  	"version_translation_status" "enum__appearance_v_version_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "admin_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"languages_en" boolean DEFAULT true,
  	"languages_ar" boolean DEFAULT true,
  	"languages_ku" boolean DEFAULT true,
  	"languages_zza" boolean DEFAULT true,
  	"legal_updated_at" timestamp(3) with time zone,
  	"review_status" "enum_admin_settings_review_status",
  	"_status" "enum_admin_settings_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "admin_settings_locales" (
  	"legal_kvkk" jsonb,
  	"legal_cookies" jsonb,
  	"legal_imprint" jsonb,
  	"translation_status" "enum_admin_settings_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_admin_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_languages_en" boolean DEFAULT true,
  	"version_languages_ar" boolean DEFAULT true,
  	"version_languages_ku" boolean DEFAULT true,
  	"version_languages_zza" boolean DEFAULT true,
  	"version_legal_updated_at" timestamp(3) with time zone,
  	"version_review_status" "enum__admin_settings_v_version_review_status",
  	"version__status" "enum__admin_settings_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__admin_settings_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_admin_settings_v_locales" (
  	"version_legal_kvkk" jsonb,
  	"version_legal_cookies" jsonb,
  	"version_legal_imprint" jsonb,
  	"version_translation_status" "enum__admin_settings_v_version_translation_status" DEFAULT 'eksik',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "about_page_milestones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "about_page_milestones_locales" (
  	"year_label" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "about_page_principles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_about_page_principles_icon"
  );
  
  CREATE TABLE "about_page_principles_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "about_page_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"href" varchar,
  	"show_on_home" boolean DEFAULT false
  );
  
  CREATE TABLE "about_page_services_locales" (
  	"title" varchar,
  	"short_title" varchar,
  	"description" varchar,
  	"short_description" varchar,
  	"link_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "about_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"review_status" "enum_about_page_review_status",
  	"_status" "enum_about_page_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "about_page_locales" (
  	"history" jsonb,
  	"translation_status" "enum_about_page_translation_status" DEFAULT 'eksik',
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_about_page_v_version_milestones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_page_v_version_milestones_locales" (
  	"year_label" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_about_page_v_version_principles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon" "enum__about_page_v_version_principles_icon",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_page_v_version_principles_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_about_page_v_version_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"href" varchar,
  	"show_on_home" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_page_v_version_services_locales" (
  	"title" varchar,
  	"short_title" varchar,
  	"description" varchar,
  	"short_description" varchar,
  	"link_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_about_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_review_status" "enum__about_page_v_version_review_status",
  	"version__status" "enum__about_page_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__about_page_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_about_page_v_locales" (
  	"version_history" jsonb,
  	"version_translation_status" "enum__about_page_v_version_translation_status" DEFAULT 'eksik',
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "risale_page_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_risale_page_facts_icon"
  );
  
  CREATE TABLE "risale_page_facts_locales" (
  	"label" varchar,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "risale_page_topics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_risale_page_topics_icon"
  );
  
  CREATE TABLE "risale_page_topics_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "risale_page_life_events" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"year" varchar
  );
  
  CREATE TABLE "risale_page_life_events_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "risale_page_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_risale_page_history_icon",
  	"years" varchar
  );
  
  CREATE TABLE "risale_page_history_locales" (
  	"place" varchar,
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "risale_page_join_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "risale_page_join_steps_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "risale_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"review_status" "enum_risale_page_review_status",
  	"_status" "enum_risale_page_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "risale_page_locales" (
  	"hero_lead" varchar,
  	"what_is" jsonb,
  	"topics_lead" varchar,
  	"bio" jsonb,
  	"history_lead" varchar,
  	"sources_note" varchar,
  	"starters_tip" varchar,
  	"translation_status" "enum_risale_page_translation_status" DEFAULT 'eksik',
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v_version_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon" "enum__risale_page_v_version_facts_icon",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_risale_page_v_version_facts_locales" (
  	"label" varchar,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v_version_topics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon" "enum__risale_page_v_version_topics_icon",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_risale_page_v_version_topics_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v_version_life_events" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"year" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_risale_page_v_version_life_events_locales" (
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v_version_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon" "enum__risale_page_v_version_history_icon",
  	"years" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_risale_page_v_version_history_locales" (
  	"place" varchar,
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v_version_join_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_risale_page_v_version_join_steps_locales" (
  	"title" varchar,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_risale_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_review_status" "enum__risale_page_v_version_review_status",
  	"version__status" "enum__risale_page_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__risale_page_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_risale_page_v_locales" (
  	"version_hero_lead" varchar,
  	"version_what_is" jsonb,
  	"version_topics_lead" varchar,
  	"version_bio" jsonb,
  	"version_history_lead" varchar,
  	"version_sources_note" varchar,
  	"version_starters_tip" varchar,
  	"version_translation_status" "enum__risale_page_v_version_translation_status" DEFAULT 'eksik',
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_meta_image_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "system_status" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"first_seen_at" timestamp(3) with time zone,
  	"jobs_nightly_refresh_last_run_at" timestamp(3) with time zone,
  	"jobs_nightly_refresh_last_success_at" timestamp(3) with time zone,
  	"jobs_nightly_refresh_ok" boolean,
  	"jobs_nightly_refresh_message" varchar,
  	"jobs_prayer_times_last_run_at" timestamp(3) with time zone,
  	"jobs_prayer_times_last_success_at" timestamp(3) with time zone,
  	"jobs_prayer_times_ok" boolean,
  	"jobs_prayer_times_message" varchar,
  	"jobs_notifications_last_run_at" timestamp(3) with time zone,
  	"jobs_notifications_last_success_at" timestamp(3) with time zone,
  	"jobs_notifications_ok" boolean,
  	"jobs_notifications_message" varchar,
  	"jobs_site_check_last_run_at" timestamp(3) with time zone,
  	"jobs_site_check_last_success_at" timestamp(3) with time zone,
  	"jobs_site_check_ok" boolean,
  	"jobs_site_check_message" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_jobs_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "announcements_previous_slugs" ADD CONSTRAINT "announcements_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_program_id_registration_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."registration_programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_madrasa_id_madrasas_id_fk" FOREIGN KEY ("madrasa_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements_locales" ADD CONSTRAINT "announcements_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements_locales" ADD CONSTRAINT "announcements_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements_rels" ADD CONSTRAINT "announcements_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements_rels" ADD CONSTRAINT "announcements_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_version_previous_slugs" ADD CONSTRAINT "_announcements_v_version_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_parent_id_announcements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_cover_image_id_media_id_fk" FOREIGN KEY ("version_cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_program_id_registration_programs_id_fk" FOREIGN KEY ("version_program_id") REFERENCES "public"."registration_programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_madrasa_id_madrasas_id_fk" FOREIGN KEY ("version_madrasa_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v_locales" ADD CONSTRAINT "_announcements_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v_locales" ADD CONSTRAINT "_announcements_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_rels" ADD CONSTRAINT "_announcements_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_rels" ADD CONSTRAINT "_announcements_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_exceptions" ADD CONSTRAINT "lessons_exceptions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_exceptions_locales" ADD CONSTRAINT "lessons_exceptions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_exceptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_previous_slugs" ADD CONSTRAINT "lessons_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons" ADD CONSTRAINT "lessons_madrasa_id_madrasas_id_fk" FOREIGN KEY ("madrasa_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons" ADD CONSTRAINT "lessons_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_locales" ADD CONSTRAINT "lessons_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_version_exceptions" ADD CONSTRAINT "_lessons_v_version_exceptions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_version_exceptions_locales" ADD CONSTRAINT "_lessons_v_version_exceptions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v_version_exceptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_version_previous_slugs" ADD CONSTRAINT "_lessons_v_version_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_parent_id_lessons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_version_madrasa_id_madrasas_id_fk" FOREIGN KEY ("version_madrasa_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v_locales" ADD CONSTRAINT "_lessons_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "calendar_notes_locales" ADD CONSTRAINT "calendar_notes_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."calendar_notes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_calendar_notes_v" ADD CONSTRAINT "_calendar_notes_v_parent_id_calendar_notes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."calendar_notes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_calendar_notes_v_locales" ADD CONSTRAINT "_calendar_notes_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_calendar_notes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero_buttons" ADD CONSTRAINT "pages_blocks_page_hero_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_page_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero_buttons_locales" ADD CONSTRAINT "pages_blocks_page_hero_buttons_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_page_hero_buttons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero" ADD CONSTRAINT "pages_blocks_page_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero" ADD CONSTRAINT "pages_blocks_page_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_page_hero_locales" ADD CONSTRAINT "pages_blocks_page_hero_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_page_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_rich_text" ADD CONSTRAINT "pages_blocks_rich_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_rich_text_locales" ADD CONSTRAINT "pages_blocks_rich_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_rich_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_image_text" ADD CONSTRAINT "pages_blocks_image_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_image_text" ADD CONSTRAINT "pages_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_image_text_locales" ADD CONSTRAINT "pages_blocks_image_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_image_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_cards_items" ADD CONSTRAINT "pages_blocks_cards_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_cards_items" ADD CONSTRAINT "pages_blocks_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_cards_items_locales" ADD CONSTRAINT "pages_blocks_cards_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_cards_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_cards" ADD CONSTRAINT "pages_blocks_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_cards_locales" ADD CONSTRAINT "pages_blocks_cards_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_steps_items" ADD CONSTRAINT "pages_blocks_steps_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_steps_items_locales" ADD CONSTRAINT "pages_blocks_steps_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_steps_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_steps" ADD CONSTRAINT "pages_blocks_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_steps_locales" ADD CONSTRAINT "pages_blocks_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq_items" ADD CONSTRAINT "pages_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq_items_locales" ADD CONSTRAINT "pages_blocks_faq_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_faq_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq" ADD CONSTRAINT "pages_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq_locales" ADD CONSTRAINT "pages_blocks_faq_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_call_to_action" ADD CONSTRAINT "pages_blocks_call_to_action_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_call_to_action_locales" ADD CONSTRAINT "pages_blocks_call_to_action_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_call_to_action"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_quote" ADD CONSTRAINT "pages_blocks_quote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_quote_locales" ADD CONSTRAINT "pages_blocks_quote_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_quote"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_box" ADD CONSTRAINT "pages_blocks_contact_box_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_box_locales" ADD CONSTRAINT "pages_blocks_contact_box_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_contact_box"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_lesson_list" ADD CONSTRAINT "pages_blocks_lesson_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_lesson_list_locales" ADD CONSTRAINT "pages_blocks_lesson_list_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_lesson_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_announcement_list" ADD CONSTRAINT "pages_blocks_announcement_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_announcement_list_locales" ADD CONSTRAINT "pages_blocks_announcement_list_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_announcement_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_previous_slugs" ADD CONSTRAINT "pages_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero_buttons" ADD CONSTRAINT "_pages_v_blocks_page_hero_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_page_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero_buttons_locales" ADD CONSTRAINT "_pages_v_blocks_page_hero_buttons_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_page_hero_buttons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero" ADD CONSTRAINT "_pages_v_blocks_page_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero" ADD CONSTRAINT "_pages_v_blocks_page_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_page_hero_locales" ADD CONSTRAINT "_pages_v_blocks_page_hero_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_page_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_rich_text" ADD CONSTRAINT "_pages_v_blocks_rich_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_rich_text_locales" ADD CONSTRAINT "_pages_v_blocks_rich_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_rich_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_image_text" ADD CONSTRAINT "_pages_v_blocks_image_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_image_text" ADD CONSTRAINT "_pages_v_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_image_text_locales" ADD CONSTRAINT "_pages_v_blocks_image_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_image_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cards_items" ADD CONSTRAINT "_pages_v_blocks_cards_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cards_items" ADD CONSTRAINT "_pages_v_blocks_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cards_items_locales" ADD CONSTRAINT "_pages_v_blocks_cards_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_cards_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cards" ADD CONSTRAINT "_pages_v_blocks_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_cards_locales" ADD CONSTRAINT "_pages_v_blocks_cards_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_steps_items" ADD CONSTRAINT "_pages_v_blocks_steps_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_steps_items_locales" ADD CONSTRAINT "_pages_v_blocks_steps_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_steps_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_steps" ADD CONSTRAINT "_pages_v_blocks_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_steps_locales" ADD CONSTRAINT "_pages_v_blocks_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq_items" ADD CONSTRAINT "_pages_v_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq_items_locales" ADD CONSTRAINT "_pages_v_blocks_faq_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_faq_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq" ADD CONSTRAINT "_pages_v_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq_locales" ADD CONSTRAINT "_pages_v_blocks_faq_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_call_to_action" ADD CONSTRAINT "_pages_v_blocks_call_to_action_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_call_to_action_locales" ADD CONSTRAINT "_pages_v_blocks_call_to_action_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_call_to_action"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_quote" ADD CONSTRAINT "_pages_v_blocks_quote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_quote_locales" ADD CONSTRAINT "_pages_v_blocks_quote_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_quote"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_box" ADD CONSTRAINT "_pages_v_blocks_contact_box_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_box_locales" ADD CONSTRAINT "_pages_v_blocks_contact_box_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_contact_box"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_lesson_list" ADD CONSTRAINT "_pages_v_blocks_lesson_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_lesson_list_locales" ADD CONSTRAINT "_pages_v_blocks_lesson_list_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_lesson_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_announcement_list" ADD CONSTRAINT "_pages_v_blocks_announcement_list_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_announcement_list_locales" ADD CONSTRAINT "_pages_v_blocks_announcement_list_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_announcement_list"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_previous_slugs" ADD CONSTRAINT "_pages_v_version_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_locales" ADD CONSTRAINT "_pages_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_locales" ADD CONSTRAINT "_pages_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "daily_quotes_locales" ADD CONSTRAINT "daily_quotes_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."daily_quotes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_daily_quotes_v" ADD CONSTRAINT "_daily_quotes_v_parent_id_daily_quotes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."daily_quotes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_daily_quotes_v_locales" ADD CONSTRAINT "_daily_quotes_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_daily_quotes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "works_locales" ADD CONSTRAINT "works_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_works_v" ADD CONSTRAINT "_works_v_parent_id_works_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."works"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_works_v_locales" ADD CONSTRAINT "_works_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_works_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_services" ADD CONSTRAINT "madrasas_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."madrasas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_services_locales" ADD CONSTRAINT "madrasas_services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."madrasas_services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_previous_slugs" ADD CONSTRAINT "madrasas_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."madrasas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_locales" ADD CONSTRAINT "madrasas_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "madrasas_locales" ADD CONSTRAINT "madrasas_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."madrasas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_rels" ADD CONSTRAINT "madrasas_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."madrasas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "madrasas_rels" ADD CONSTRAINT "madrasas_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v_version_services" ADD CONSTRAINT "_madrasas_v_version_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_madrasas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v_version_services_locales" ADD CONSTRAINT "_madrasas_v_version_services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_madrasas_v_version_services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v_version_previous_slugs" ADD CONSTRAINT "_madrasas_v_version_previous_slugs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_madrasas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v" ADD CONSTRAINT "_madrasas_v_parent_id_madrasas_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_madrasas_v_locales" ADD CONSTRAINT "_madrasas_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_madrasas_v_locales" ADD CONSTRAINT "_madrasas_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_madrasas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v_rels" ADD CONSTRAINT "_madrasas_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_madrasas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_madrasas_v_rels" ADD CONSTRAINT "_madrasas_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "registration_programs" ADD CONSTRAINT "registration_programs_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "registration_programs" ADD CONSTRAINT "registration_programs_default_contact_id_contact_points_id_fk" FOREIGN KEY ("default_contact_id") REFERENCES "public"."contact_points"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "registration_programs_locales" ADD CONSTRAINT "registration_programs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."registration_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_registration_programs_v" ADD CONSTRAINT "_registration_programs_v_parent_id_registration_programs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."registration_programs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_registration_programs_v" ADD CONSTRAINT "_registration_programs_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_registration_programs_v" ADD CONSTRAINT "_registration_programs_v_version_default_contact_id_contact_points_id_fk" FOREIGN KEY ("version_default_contact_id") REFERENCES "public"."contact_points"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_registration_programs_v_locales" ADD CONSTRAINT "_registration_programs_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_registration_programs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_points_regions" ADD CONSTRAINT "contact_points_regions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_points"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_points_locales" ADD CONSTRAINT "contact_points_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contact_points"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_points_rels" ADD CONSTRAINT "contact_points_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_points"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_points_rels" ADD CONSTRAINT "contact_points_rels_registration_programs_fk" FOREIGN KEY ("registration_programs_id") REFERENCES "public"."registration_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contact_points_v_version_regions" ADD CONSTRAINT "_contact_points_v_version_regions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_contact_points_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contact_points_v" ADD CONSTRAINT "_contact_points_v_parent_id_contact_points_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_points"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_points_v_locales" ADD CONSTRAINT "_contact_points_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_contact_points_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contact_points_v_rels" ADD CONSTRAINT "_contact_points_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_contact_points_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contact_points_v_rels" ADD CONSTRAINT "_contact_points_v_rels_registration_programs_fk" FOREIGN KEY ("registration_programs_id") REFERENCES "public"."registration_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "board_members" ADD CONSTRAINT "board_members_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "board_members_locales" ADD CONSTRAINT "board_members_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."board_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_board_members_v" ADD CONSTRAINT "_board_members_v_parent_id_board_members_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."board_members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_board_members_v" ADD CONSTRAINT "_board_members_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_board_members_v_locales" ADD CONSTRAINT "_board_members_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_board_members_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ui_texts_locales" ADD CONSTRAINT "ui_texts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ui_texts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ui_texts_v" ADD CONSTRAINT "_ui_texts_v_parent_id_ui_texts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ui_texts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ui_texts_v_locales" ADD CONSTRAINT "_ui_texts_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_ui_texts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_languages" ADD CONSTRAINT "users_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_checks_findings" ADD CONSTRAINT "site_checks_findings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_checks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_announcements_fk" FOREIGN KEY ("announcements_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_calendar_notes_fk" FOREIGN KEY ("calendar_notes_id") REFERENCES "public"."calendar_notes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_daily_quotes_fk" FOREIGN KEY ("daily_quotes_id") REFERENCES "public"."daily_quotes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_works_fk" FOREIGN KEY ("works_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_madrasas_fk" FOREIGN KEY ("madrasas_id") REFERENCES "public"."madrasas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_registration_programs_fk" FOREIGN KEY ("registration_programs_id") REFERENCES "public"."registration_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_points_fk" FOREIGN KEY ("contact_points_id") REFERENCES "public"."contact_points"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_board_members_fk" FOREIGN KEY ("board_members_id") REFERENCES "public"."board_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ui_texts_fk" FOREIGN KEY ("ui_texts_id") REFERENCES "public"."ui_texts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prayer_times_fk" FOREIGN KEY ("prayer_times_id") REFERENCES "public"."prayer_times"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_push_subscriptions_fk" FOREIGN KEY ("push_subscriptions_id") REFERENCES "public"."push_subscriptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_visiting_hours" ADD CONSTRAINT "site_settings_visiting_hours_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_visiting_hours_locales" ADD CONSTRAINT "site_settings_visiting_hours_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_visiting_hours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_faq" ADD CONSTRAINT "site_settings_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_faq_locales" ADD CONSTRAINT "site_settings_faq_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_headquarters_id_madrasas_id_fk" FOREIGN KEY ("headquarters_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_visiting_hours" ADD CONSTRAINT "_site_settings_v_version_visiting_hours_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_visiting_hours_locales" ADD CONSTRAINT "_site_settings_v_version_visiting_hours_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v_version_visiting_hours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_faq" ADD CONSTRAINT "_site_settings_v_version_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_faq_locales" ADD CONSTRAINT "_site_settings_v_version_faq_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v_version_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_headquarters_id_madrasas_id_fk" FOREIGN KEY ("version_headquarters_id") REFERENCES "public"."madrasas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_settings_v_locales" ADD CONSTRAINT "_site_settings_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_home_sections" ADD CONSTRAINT "appearance_home_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_footer_links_about" ADD CONSTRAINT "appearance_footer_links_about_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_footer_links_about_locales" ADD CONSTRAINT "appearance_footer_links_about_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance_footer_links_about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_footer_links_programs" ADD CONSTRAINT "appearance_footer_links_programs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance_footer_links_programs_locales" ADD CONSTRAINT "appearance_footer_links_programs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance_footer_links_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_app_icon_id_media_id_fk" FOREIGN KEY ("app_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_share_image_id_media_id_fk" FOREIGN KEY ("share_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_about_hero_image_id_media_id_fk" FOREIGN KEY ("page_images_about_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_programs_hero_image_id_media_id_fk" FOREIGN KEY ("page_images_programs_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_madrasas_hero_image_id_media_id_fk" FOREIGN KEY ("page_images_madrasas_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_registration_hero_image_id_media_id_fk" FOREIGN KEY ("page_images_registration_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_risale_image_image_id_media_id_fk" FOREIGN KEY ("page_images_risale_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_home_lessons_image_image_id_media_id_fk" FOREIGN KEY ("page_images_home_lessons_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_film_image_image_id_media_id_fk" FOREIGN KEY ("page_images_film_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_band_image_image_id_media_id_fk" FOREIGN KEY ("page_images_band_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_page_images_registration_cta_image_image_id_media_id_fk" FOREIGN KEY ("page_images_registration_cta_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance_locales" ADD CONSTRAINT "appearance_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."appearance"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_home_sections" ADD CONSTRAINT "_appearance_v_version_home_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_footer_links_about" ADD CONSTRAINT "_appearance_v_version_footer_links_about_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_footer_links_about_locales" ADD CONSTRAINT "_appearance_v_version_footer_links_about_locales_parent_i_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v_version_footer_links_about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_footer_links_programs" ADD CONSTRAINT "_appearance_v_version_footer_links_programs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v_version_footer_links_programs_locales" ADD CONSTRAINT "_appearance_v_version_footer_links_programs_locales_paren_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v_version_footer_links_programs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_app_icon_id_media_id_fk" FOREIGN KEY ("version_app_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_share_image_id_media_id_fk" FOREIGN KEY ("version_share_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_about_hero_image_id_media_id_fk" FOREIGN KEY ("version_page_images_about_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_programs_hero_image_id_media_id_fk" FOREIGN KEY ("version_page_images_programs_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_madrasas_hero_image_id_media_id_fk" FOREIGN KEY ("version_page_images_madrasas_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_registration_hero_image_id_media_id_fk" FOREIGN KEY ("version_page_images_registration_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_risale_image_image_id_media_id_fk" FOREIGN KEY ("version_page_images_risale_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_home_lessons_image_image_id_media_id_fk" FOREIGN KEY ("version_page_images_home_lessons_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_film_image_image_id_media_id_fk" FOREIGN KEY ("version_page_images_film_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_band_image_image_id_media_id_fk" FOREIGN KEY ("version_page_images_band_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_page_images_registration_cta_image_image_id_media_id_fk" FOREIGN KEY ("version_page_images_registration_cta_image_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v_locales" ADD CONSTRAINT "_appearance_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_appearance_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admin_settings_locales" ADD CONSTRAINT "admin_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admin_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_admin_settings_v_locales" ADD CONSTRAINT "_admin_settings_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_admin_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_milestones" ADD CONSTRAINT "about_page_milestones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_milestones_locales" ADD CONSTRAINT "about_page_milestones_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page_milestones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_principles" ADD CONSTRAINT "about_page_principles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_principles_locales" ADD CONSTRAINT "about_page_principles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page_principles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_services" ADD CONSTRAINT "about_page_services_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_page_services" ADD CONSTRAINT "about_page_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_services_locales" ADD CONSTRAINT "about_page_services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page_services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_locales" ADD CONSTRAINT "about_page_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_page_locales" ADD CONSTRAINT "about_page_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_milestones" ADD CONSTRAINT "_about_page_v_version_milestones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_milestones_locales" ADD CONSTRAINT "_about_page_v_version_milestones_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v_version_milestones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_principles" ADD CONSTRAINT "_about_page_v_version_principles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_principles_locales" ADD CONSTRAINT "_about_page_v_version_principles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v_version_principles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_services" ADD CONSTRAINT "_about_page_v_version_services_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_services" ADD CONSTRAINT "_about_page_v_version_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_version_services_locales" ADD CONSTRAINT "_about_page_v_version_services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v_version_services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_page_v_locales" ADD CONSTRAINT "_about_page_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_about_page_v_locales" ADD CONSTRAINT "_about_page_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_facts" ADD CONSTRAINT "risale_page_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_facts_locales" ADD CONSTRAINT "risale_page_facts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page_facts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_topics" ADD CONSTRAINT "risale_page_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_topics_locales" ADD CONSTRAINT "risale_page_topics_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_life_events" ADD CONSTRAINT "risale_page_life_events_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_life_events_locales" ADD CONSTRAINT "risale_page_life_events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page_life_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_history" ADD CONSTRAINT "risale_page_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_history_locales" ADD CONSTRAINT "risale_page_history_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page_history"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_join_steps" ADD CONSTRAINT "risale_page_join_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_join_steps_locales" ADD CONSTRAINT "risale_page_join_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page_join_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "risale_page_locales" ADD CONSTRAINT "risale_page_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "risale_page_locales" ADD CONSTRAINT "risale_page_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."risale_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_facts" ADD CONSTRAINT "_risale_page_v_version_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_facts_locales" ADD CONSTRAINT "_risale_page_v_version_facts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v_version_facts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_topics" ADD CONSTRAINT "_risale_page_v_version_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_topics_locales" ADD CONSTRAINT "_risale_page_v_version_topics_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v_version_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_life_events" ADD CONSTRAINT "_risale_page_v_version_life_events_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_life_events_locales" ADD CONSTRAINT "_risale_page_v_version_life_events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v_version_life_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_history" ADD CONSTRAINT "_risale_page_v_version_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_history_locales" ADD CONSTRAINT "_risale_page_v_version_history_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v_version_history"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_join_steps" ADD CONSTRAINT "_risale_page_v_version_join_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_version_join_steps_locales" ADD CONSTRAINT "_risale_page_v_version_join_steps_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v_version_join_steps"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_risale_page_v_locales" ADD CONSTRAINT "_risale_page_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_risale_page_v_locales" ADD CONSTRAINT "_risale_page_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_risale_page_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "announcements_previous_slugs_order_idx" ON "announcements_previous_slugs" USING btree ("_order");
  CREATE INDEX "announcements_previous_slugs_parent_id_idx" ON "announcements_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "announcements_cover_image_idx" ON "announcements" USING btree ("cover_image_id");
  CREATE INDEX "announcements_program_idx" ON "announcements" USING btree ("program_id");
  CREATE INDEX "announcements_madrasa_idx" ON "announcements" USING btree ("madrasa_id");
  CREATE UNIQUE INDEX "announcements_slug_idx" ON "announcements" USING btree ("slug");
  CREATE INDEX "announcements_updated_at_idx" ON "announcements" USING btree ("updated_at");
  CREATE INDEX "announcements_created_at_idx" ON "announcements" USING btree ("created_at");
  CREATE INDEX "announcements_deleted_at_idx" ON "announcements" USING btree ("deleted_at");
  CREATE INDEX "announcements__status_idx" ON "announcements" USING btree ("_status");
  CREATE INDEX "announcements_search_text_idx" ON "announcements_locales" USING btree ("search_text","_locale");
  CREATE INDEX "announcements_meta_meta_image_idx" ON "announcements_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "announcements_locales_locale_parent_id_unique" ON "announcements_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "announcements_locales_parent_id_idx" ON "announcements_locales" USING btree ("_parent_id");
  CREATE INDEX "announcements_rels_order_idx" ON "announcements_rels" USING btree ("order");
  CREATE INDEX "announcements_rels_parent_idx" ON "announcements_rels" USING btree ("parent_id");
  CREATE INDEX "announcements_rels_path_idx" ON "announcements_rels" USING btree ("path");
  CREATE INDEX "announcements_rels_media_id_idx" ON "announcements_rels" USING btree ("media_id");
  CREATE INDEX "_announcements_v_version_previous_slugs_order_idx" ON "_announcements_v_version_previous_slugs" USING btree ("_order");
  CREATE INDEX "_announcements_v_version_previous_slugs_parent_id_idx" ON "_announcements_v_version_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "_announcements_v_parent_idx" ON "_announcements_v" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_version_version_cover_image_idx" ON "_announcements_v" USING btree ("version_cover_image_id");
  CREATE INDEX "_announcements_v_version_version_program_idx" ON "_announcements_v" USING btree ("version_program_id");
  CREATE INDEX "_announcements_v_version_version_madrasa_idx" ON "_announcements_v" USING btree ("version_madrasa_id");
  CREATE INDEX "_announcements_v_version_version_slug_idx" ON "_announcements_v" USING btree ("version_slug");
  CREATE INDEX "_announcements_v_version_version_updated_at_idx" ON "_announcements_v" USING btree ("version_updated_at");
  CREATE INDEX "_announcements_v_version_version_created_at_idx" ON "_announcements_v" USING btree ("version_created_at");
  CREATE INDEX "_announcements_v_version_version_deleted_at_idx" ON "_announcements_v" USING btree ("version_deleted_at");
  CREATE INDEX "_announcements_v_version_version__status_idx" ON "_announcements_v" USING btree ("version__status");
  CREATE INDEX "_announcements_v_created_at_idx" ON "_announcements_v" USING btree ("created_at");
  CREATE INDEX "_announcements_v_updated_at_idx" ON "_announcements_v" USING btree ("updated_at");
  CREATE INDEX "_announcements_v_snapshot_idx" ON "_announcements_v" USING btree ("snapshot");
  CREATE INDEX "_announcements_v_published_locale_idx" ON "_announcements_v" USING btree ("published_locale");
  CREATE INDEX "_announcements_v_latest_idx" ON "_announcements_v" USING btree ("latest");
  CREATE INDEX "_announcements_v_autosave_idx" ON "_announcements_v" USING btree ("autosave");
  CREATE INDEX "_announcements_v_version_version_search_text_idx" ON "_announcements_v_locales" USING btree ("version_search_text","_locale");
  CREATE INDEX "_announcements_v_version_meta_version_meta_image_idx" ON "_announcements_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_announcements_v_locales_locale_parent_id_unique" ON "_announcements_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_announcements_v_locales_parent_id_idx" ON "_announcements_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_announcements_v_rels_order_idx" ON "_announcements_v_rels" USING btree ("order");
  CREATE INDEX "_announcements_v_rels_parent_idx" ON "_announcements_v_rels" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_rels_path_idx" ON "_announcements_v_rels" USING btree ("path");
  CREATE INDEX "_announcements_v_rels_media_id_idx" ON "_announcements_v_rels" USING btree ("media_id");
  CREATE INDEX "lessons_exceptions_order_idx" ON "lessons_exceptions" USING btree ("_order");
  CREATE INDEX "lessons_exceptions_parent_id_idx" ON "lessons_exceptions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_exceptions_locales_locale_parent_id_unique" ON "lessons_exceptions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_exceptions_locales_parent_id_idx" ON "lessons_exceptions_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_previous_slugs_order_idx" ON "lessons_previous_slugs" USING btree ("_order");
  CREATE INDEX "lessons_previous_slugs_parent_id_idx" ON "lessons_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "lessons_madrasa_idx" ON "lessons" USING btree ("madrasa_id");
  CREATE INDEX "lessons_image_idx" ON "lessons" USING btree ("image_id");
  CREATE UNIQUE INDEX "lessons_slug_idx" ON "lessons" USING btree ("slug");
  CREATE INDEX "lessons_updated_at_idx" ON "lessons" USING btree ("updated_at");
  CREATE INDEX "lessons_created_at_idx" ON "lessons" USING btree ("created_at");
  CREATE INDEX "lessons_deleted_at_idx" ON "lessons" USING btree ("deleted_at");
  CREATE INDEX "lessons__status_idx" ON "lessons" USING btree ("_status");
  CREATE INDEX "lessons_search_text_idx" ON "lessons_locales" USING btree ("search_text","_locale");
  CREATE UNIQUE INDEX "lessons_locales_locale_parent_id_unique" ON "lessons_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_locales_parent_id_idx" ON "lessons_locales" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_version_exceptions_order_idx" ON "_lessons_v_version_exceptions" USING btree ("_order");
  CREATE INDEX "_lessons_v_version_exceptions_parent_id_idx" ON "_lessons_v_version_exceptions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_lessons_v_version_exceptions_locales_locale_parent_id_uniqu" ON "_lessons_v_version_exceptions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_lessons_v_version_exceptions_locales_parent_id_idx" ON "_lessons_v_version_exceptions_locales" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_version_previous_slugs_order_idx" ON "_lessons_v_version_previous_slugs" USING btree ("_order");
  CREATE INDEX "_lessons_v_version_previous_slugs_parent_id_idx" ON "_lessons_v_version_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_parent_idx" ON "_lessons_v" USING btree ("parent_id");
  CREATE INDEX "_lessons_v_version_version_madrasa_idx" ON "_lessons_v" USING btree ("version_madrasa_id");
  CREATE INDEX "_lessons_v_version_version_image_idx" ON "_lessons_v" USING btree ("version_image_id");
  CREATE INDEX "_lessons_v_version_version_slug_idx" ON "_lessons_v" USING btree ("version_slug");
  CREATE INDEX "_lessons_v_version_version_updated_at_idx" ON "_lessons_v" USING btree ("version_updated_at");
  CREATE INDEX "_lessons_v_version_version_created_at_idx" ON "_lessons_v" USING btree ("version_created_at");
  CREATE INDEX "_lessons_v_version_version_deleted_at_idx" ON "_lessons_v" USING btree ("version_deleted_at");
  CREATE INDEX "_lessons_v_version_version__status_idx" ON "_lessons_v" USING btree ("version__status");
  CREATE INDEX "_lessons_v_created_at_idx" ON "_lessons_v" USING btree ("created_at");
  CREATE INDEX "_lessons_v_updated_at_idx" ON "_lessons_v" USING btree ("updated_at");
  CREATE INDEX "_lessons_v_snapshot_idx" ON "_lessons_v" USING btree ("snapshot");
  CREATE INDEX "_lessons_v_published_locale_idx" ON "_lessons_v" USING btree ("published_locale");
  CREATE INDEX "_lessons_v_latest_idx" ON "_lessons_v" USING btree ("latest");
  CREATE INDEX "_lessons_v_autosave_idx" ON "_lessons_v" USING btree ("autosave");
  CREATE INDEX "_lessons_v_version_version_search_text_idx" ON "_lessons_v_locales" USING btree ("version_search_text","_locale");
  CREATE UNIQUE INDEX "_lessons_v_locales_locale_parent_id_unique" ON "_lessons_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_lessons_v_locales_parent_id_idx" ON "_lessons_v_locales" USING btree ("_parent_id");
  CREATE INDEX "calendar_notes_seed_key_idx" ON "calendar_notes" USING btree ("seed_key");
  CREATE INDEX "calendar_notes_updated_at_idx" ON "calendar_notes" USING btree ("updated_at");
  CREATE INDEX "calendar_notes_created_at_idx" ON "calendar_notes" USING btree ("created_at");
  CREATE INDEX "calendar_notes_deleted_at_idx" ON "calendar_notes" USING btree ("deleted_at");
  CREATE INDEX "calendar_notes__status_idx" ON "calendar_notes" USING btree ("_status");
  CREATE UNIQUE INDEX "calendar_notes_locales_locale_parent_id_unique" ON "calendar_notes_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "calendar_notes_locales_parent_id_idx" ON "calendar_notes_locales" USING btree ("_parent_id");
  CREATE INDEX "_calendar_notes_v_parent_idx" ON "_calendar_notes_v" USING btree ("parent_id");
  CREATE INDEX "_calendar_notes_v_version_version_seed_key_idx" ON "_calendar_notes_v" USING btree ("version_seed_key");
  CREATE INDEX "_calendar_notes_v_version_version_updated_at_idx" ON "_calendar_notes_v" USING btree ("version_updated_at");
  CREATE INDEX "_calendar_notes_v_version_version_created_at_idx" ON "_calendar_notes_v" USING btree ("version_created_at");
  CREATE INDEX "_calendar_notes_v_version_version_deleted_at_idx" ON "_calendar_notes_v" USING btree ("version_deleted_at");
  CREATE INDEX "_calendar_notes_v_version_version__status_idx" ON "_calendar_notes_v" USING btree ("version__status");
  CREATE INDEX "_calendar_notes_v_created_at_idx" ON "_calendar_notes_v" USING btree ("created_at");
  CREATE INDEX "_calendar_notes_v_updated_at_idx" ON "_calendar_notes_v" USING btree ("updated_at");
  CREATE INDEX "_calendar_notes_v_snapshot_idx" ON "_calendar_notes_v" USING btree ("snapshot");
  CREATE INDEX "_calendar_notes_v_published_locale_idx" ON "_calendar_notes_v" USING btree ("published_locale");
  CREATE INDEX "_calendar_notes_v_latest_idx" ON "_calendar_notes_v" USING btree ("latest");
  CREATE INDEX "_calendar_notes_v_autosave_idx" ON "_calendar_notes_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_calendar_notes_v_locales_locale_parent_id_unique" ON "_calendar_notes_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_calendar_notes_v_locales_parent_id_idx" ON "_calendar_notes_v_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_page_hero_buttons_order_idx" ON "pages_blocks_page_hero_buttons" USING btree ("_order");
  CREATE INDEX "pages_blocks_page_hero_buttons_parent_id_idx" ON "pages_blocks_page_hero_buttons" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "pages_blocks_page_hero_buttons_locales_locale_parent_id_uniq" ON "pages_blocks_page_hero_buttons_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_page_hero_buttons_locales_parent_id_idx" ON "pages_blocks_page_hero_buttons_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_page_hero_order_idx" ON "pages_blocks_page_hero" USING btree ("_order");
  CREATE INDEX "pages_blocks_page_hero_parent_id_idx" ON "pages_blocks_page_hero" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_page_hero_path_idx" ON "pages_blocks_page_hero" USING btree ("_path");
  CREATE INDEX "pages_blocks_page_hero_image_idx" ON "pages_blocks_page_hero" USING btree ("image_id");
  CREATE UNIQUE INDEX "pages_blocks_page_hero_locales_locale_parent_id_unique" ON "pages_blocks_page_hero_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_page_hero_locales_parent_id_idx" ON "pages_blocks_page_hero_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_rich_text_order_idx" ON "pages_blocks_rich_text" USING btree ("_order");
  CREATE INDEX "pages_blocks_rich_text_parent_id_idx" ON "pages_blocks_rich_text" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_rich_text_path_idx" ON "pages_blocks_rich_text" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_rich_text_locales_locale_parent_id_unique" ON "pages_blocks_rich_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_rich_text_locales_parent_id_idx" ON "pages_blocks_rich_text_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_image_text_order_idx" ON "pages_blocks_image_text" USING btree ("_order");
  CREATE INDEX "pages_blocks_image_text_parent_id_idx" ON "pages_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_image_text_path_idx" ON "pages_blocks_image_text" USING btree ("_path");
  CREATE INDEX "pages_blocks_image_text_image_idx" ON "pages_blocks_image_text" USING btree ("image_id");
  CREATE UNIQUE INDEX "pages_blocks_image_text_locales_locale_parent_id_unique" ON "pages_blocks_image_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_image_text_locales_parent_id_idx" ON "pages_blocks_image_text_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cards_items_order_idx" ON "pages_blocks_cards_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_cards_items_parent_id_idx" ON "pages_blocks_cards_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cards_items_image_idx" ON "pages_blocks_cards_items" USING btree ("image_id");
  CREATE UNIQUE INDEX "pages_blocks_cards_items_locales_locale_parent_id_unique" ON "pages_blocks_cards_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_cards_items_locales_parent_id_idx" ON "pages_blocks_cards_items_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cards_order_idx" ON "pages_blocks_cards" USING btree ("_order");
  CREATE INDEX "pages_blocks_cards_parent_id_idx" ON "pages_blocks_cards" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cards_path_idx" ON "pages_blocks_cards" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_cards_locales_locale_parent_id_unique" ON "pages_blocks_cards_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_cards_locales_parent_id_idx" ON "pages_blocks_cards_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_steps_items_order_idx" ON "pages_blocks_steps_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_steps_items_parent_id_idx" ON "pages_blocks_steps_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "pages_blocks_steps_items_locales_locale_parent_id_unique" ON "pages_blocks_steps_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_steps_items_locales_parent_id_idx" ON "pages_blocks_steps_items_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_steps_order_idx" ON "pages_blocks_steps" USING btree ("_order");
  CREATE INDEX "pages_blocks_steps_parent_id_idx" ON "pages_blocks_steps" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_steps_path_idx" ON "pages_blocks_steps" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_steps_locales_locale_parent_id_unique" ON "pages_blocks_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_steps_locales_parent_id_idx" ON "pages_blocks_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_items_order_idx" ON "pages_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_items_parent_id_idx" ON "pages_blocks_faq_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "pages_blocks_faq_items_locales_locale_parent_id_unique" ON "pages_blocks_faq_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_faq_items_locales_parent_id_idx" ON "pages_blocks_faq_items_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_order_idx" ON "pages_blocks_faq" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_parent_id_idx" ON "pages_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_path_idx" ON "pages_blocks_faq" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_faq_locales_locale_parent_id_unique" ON "pages_blocks_faq_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_faq_locales_parent_id_idx" ON "pages_blocks_faq_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_call_to_action_order_idx" ON "pages_blocks_call_to_action" USING btree ("_order");
  CREATE INDEX "pages_blocks_call_to_action_parent_id_idx" ON "pages_blocks_call_to_action" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_call_to_action_path_idx" ON "pages_blocks_call_to_action" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_call_to_action_locales_locale_parent_id_unique" ON "pages_blocks_call_to_action_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_call_to_action_locales_parent_id_idx" ON "pages_blocks_call_to_action_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_quote_order_idx" ON "pages_blocks_quote" USING btree ("_order");
  CREATE INDEX "pages_blocks_quote_parent_id_idx" ON "pages_blocks_quote" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_quote_path_idx" ON "pages_blocks_quote" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_quote_locales_locale_parent_id_unique" ON "pages_blocks_quote_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_quote_locales_parent_id_idx" ON "pages_blocks_quote_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_box_order_idx" ON "pages_blocks_contact_box" USING btree ("_order");
  CREATE INDEX "pages_blocks_contact_box_parent_id_idx" ON "pages_blocks_contact_box" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_box_path_idx" ON "pages_blocks_contact_box" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_contact_box_locales_locale_parent_id_unique" ON "pages_blocks_contact_box_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_contact_box_locales_parent_id_idx" ON "pages_blocks_contact_box_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_lesson_list_order_idx" ON "pages_blocks_lesson_list" USING btree ("_order");
  CREATE INDEX "pages_blocks_lesson_list_parent_id_idx" ON "pages_blocks_lesson_list" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_lesson_list_path_idx" ON "pages_blocks_lesson_list" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_lesson_list_locales_locale_parent_id_unique" ON "pages_blocks_lesson_list_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_lesson_list_locales_parent_id_idx" ON "pages_blocks_lesson_list_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_announcement_list_order_idx" ON "pages_blocks_announcement_list" USING btree ("_order");
  CREATE INDEX "pages_blocks_announcement_list_parent_id_idx" ON "pages_blocks_announcement_list" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_announcement_list_path_idx" ON "pages_blocks_announcement_list" USING btree ("_path");
  CREATE UNIQUE INDEX "pages_blocks_announcement_list_locales_locale_parent_id_uniq" ON "pages_blocks_announcement_list_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_blocks_announcement_list_locales_parent_id_idx" ON "pages_blocks_announcement_list_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_previous_slugs_order_idx" ON "pages_previous_slugs" USING btree ("_order");
  CREATE INDEX "pages_previous_slugs_parent_id_idx" ON "pages_previous_slugs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages_deleted_at_idx" ON "pages" USING btree ("deleted_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "pages_search_text_idx" ON "pages_locales" USING btree ("search_text","_locale");
  CREATE INDEX "pages_meta_meta_image_idx" ON "pages_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "pages_locales_locale_parent_id_unique" ON "pages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_locales_parent_id_idx" ON "pages_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_page_hero_buttons_order_idx" ON "_pages_v_blocks_page_hero_buttons" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_page_hero_buttons_parent_id_idx" ON "_pages_v_blocks_page_hero_buttons" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_page_hero_buttons_locales_locale_parent_id_u" ON "_pages_v_blocks_page_hero_buttons_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_page_hero_buttons_locales_parent_id_idx" ON "_pages_v_blocks_page_hero_buttons_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_page_hero_order_idx" ON "_pages_v_blocks_page_hero" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_page_hero_parent_id_idx" ON "_pages_v_blocks_page_hero" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_page_hero_path_idx" ON "_pages_v_blocks_page_hero" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_page_hero_image_idx" ON "_pages_v_blocks_page_hero" USING btree ("image_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_page_hero_locales_locale_parent_id_unique" ON "_pages_v_blocks_page_hero_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_page_hero_locales_parent_id_idx" ON "_pages_v_blocks_page_hero_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_rich_text_order_idx" ON "_pages_v_blocks_rich_text" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_rich_text_parent_id_idx" ON "_pages_v_blocks_rich_text" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_rich_text_path_idx" ON "_pages_v_blocks_rich_text" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_rich_text_locales_locale_parent_id_unique" ON "_pages_v_blocks_rich_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_rich_text_locales_parent_id_idx" ON "_pages_v_blocks_rich_text_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_image_text_order_idx" ON "_pages_v_blocks_image_text" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_image_text_parent_id_idx" ON "_pages_v_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_image_text_path_idx" ON "_pages_v_blocks_image_text" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_image_text_image_idx" ON "_pages_v_blocks_image_text" USING btree ("image_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_image_text_locales_locale_parent_id_unique" ON "_pages_v_blocks_image_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_image_text_locales_parent_id_idx" ON "_pages_v_blocks_image_text_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_items_order_idx" ON "_pages_v_blocks_cards_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_cards_items_parent_id_idx" ON "_pages_v_blocks_cards_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_items_image_idx" ON "_pages_v_blocks_cards_items" USING btree ("image_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_cards_items_locales_locale_parent_id_unique" ON "_pages_v_blocks_cards_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_items_locales_parent_id_idx" ON "_pages_v_blocks_cards_items_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_order_idx" ON "_pages_v_blocks_cards" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_cards_parent_id_idx" ON "_pages_v_blocks_cards" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_path_idx" ON "_pages_v_blocks_cards" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_cards_locales_locale_parent_id_unique" ON "_pages_v_blocks_cards_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_cards_locales_parent_id_idx" ON "_pages_v_blocks_cards_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_steps_items_order_idx" ON "_pages_v_blocks_steps_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_steps_items_parent_id_idx" ON "_pages_v_blocks_steps_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_steps_items_locales_locale_parent_id_unique" ON "_pages_v_blocks_steps_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_steps_items_locales_parent_id_idx" ON "_pages_v_blocks_steps_items_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_steps_order_idx" ON "_pages_v_blocks_steps" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_steps_parent_id_idx" ON "_pages_v_blocks_steps" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_steps_path_idx" ON "_pages_v_blocks_steps" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_steps_locales_locale_parent_id_unique" ON "_pages_v_blocks_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_steps_locales_parent_id_idx" ON "_pages_v_blocks_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_items_order_idx" ON "_pages_v_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_faq_items_parent_id_idx" ON "_pages_v_blocks_faq_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_pages_v_blocks_faq_items_locales_locale_parent_id_unique" ON "_pages_v_blocks_faq_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_items_locales_parent_id_idx" ON "_pages_v_blocks_faq_items_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_order_idx" ON "_pages_v_blocks_faq" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_faq_parent_id_idx" ON "_pages_v_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_path_idx" ON "_pages_v_blocks_faq" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_faq_locales_locale_parent_id_unique" ON "_pages_v_blocks_faq_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_locales_parent_id_idx" ON "_pages_v_blocks_faq_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_call_to_action_order_idx" ON "_pages_v_blocks_call_to_action" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_call_to_action_parent_id_idx" ON "_pages_v_blocks_call_to_action" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_call_to_action_path_idx" ON "_pages_v_blocks_call_to_action" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_call_to_action_locales_locale_parent_id_uniq" ON "_pages_v_blocks_call_to_action_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_call_to_action_locales_parent_id_idx" ON "_pages_v_blocks_call_to_action_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_quote_order_idx" ON "_pages_v_blocks_quote" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_quote_parent_id_idx" ON "_pages_v_blocks_quote" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_quote_path_idx" ON "_pages_v_blocks_quote" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_quote_locales_locale_parent_id_unique" ON "_pages_v_blocks_quote_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_quote_locales_parent_id_idx" ON "_pages_v_blocks_quote_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_box_order_idx" ON "_pages_v_blocks_contact_box" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_contact_box_parent_id_idx" ON "_pages_v_blocks_contact_box" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_box_path_idx" ON "_pages_v_blocks_contact_box" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_contact_box_locales_locale_parent_id_unique" ON "_pages_v_blocks_contact_box_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_box_locales_parent_id_idx" ON "_pages_v_blocks_contact_box_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_lesson_list_order_idx" ON "_pages_v_blocks_lesson_list" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_lesson_list_parent_id_idx" ON "_pages_v_blocks_lesson_list" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_lesson_list_path_idx" ON "_pages_v_blocks_lesson_list" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_lesson_list_locales_locale_parent_id_unique" ON "_pages_v_blocks_lesson_list_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_lesson_list_locales_parent_id_idx" ON "_pages_v_blocks_lesson_list_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_announcement_list_order_idx" ON "_pages_v_blocks_announcement_list" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_announcement_list_parent_id_idx" ON "_pages_v_blocks_announcement_list" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_announcement_list_path_idx" ON "_pages_v_blocks_announcement_list" USING btree ("_path");
  CREATE UNIQUE INDEX "_pages_v_blocks_announcement_list_locales_locale_parent_id_u" ON "_pages_v_blocks_announcement_list_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_blocks_announcement_list_locales_parent_id_idx" ON "_pages_v_blocks_announcement_list_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_previous_slugs_order_idx" ON "_pages_v_version_previous_slugs" USING btree ("_order");
  CREATE INDEX "_pages_v_version_previous_slugs_parent_id_idx" ON "_pages_v_version_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version_deleted_at_idx" ON "_pages_v" USING btree ("version_deleted_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_snapshot_idx" ON "_pages_v" USING btree ("snapshot");
  CREATE INDEX "_pages_v_published_locale_idx" ON "_pages_v" USING btree ("published_locale");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE INDEX "_pages_v_version_version_search_text_idx" ON "_pages_v_locales" USING btree ("version_search_text","_locale");
  CREATE INDEX "_pages_v_version_meta_version_meta_image_idx" ON "_pages_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_pages_v_locales_locale_parent_id_unique" ON "_pages_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_locales_parent_id_idx" ON "_pages_v_locales" USING btree ("_parent_id");
  CREATE INDEX "daily_quotes_seed_key_idx" ON "daily_quotes" USING btree ("seed_key");
  CREATE INDEX "daily_quotes_updated_at_idx" ON "daily_quotes" USING btree ("updated_at");
  CREATE INDEX "daily_quotes_created_at_idx" ON "daily_quotes" USING btree ("created_at");
  CREATE INDEX "daily_quotes_deleted_at_idx" ON "daily_quotes" USING btree ("deleted_at");
  CREATE INDEX "daily_quotes__status_idx" ON "daily_quotes" USING btree ("_status");
  CREATE UNIQUE INDEX "daily_quotes_locales_locale_parent_id_unique" ON "daily_quotes_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "daily_quotes_locales_parent_id_idx" ON "daily_quotes_locales" USING btree ("_parent_id");
  CREATE INDEX "_daily_quotes_v_parent_idx" ON "_daily_quotes_v" USING btree ("parent_id");
  CREATE INDEX "_daily_quotes_v_version_version_seed_key_idx" ON "_daily_quotes_v" USING btree ("version_seed_key");
  CREATE INDEX "_daily_quotes_v_version_version_updated_at_idx" ON "_daily_quotes_v" USING btree ("version_updated_at");
  CREATE INDEX "_daily_quotes_v_version_version_created_at_idx" ON "_daily_quotes_v" USING btree ("version_created_at");
  CREATE INDEX "_daily_quotes_v_version_version_deleted_at_idx" ON "_daily_quotes_v" USING btree ("version_deleted_at");
  CREATE INDEX "_daily_quotes_v_version_version__status_idx" ON "_daily_quotes_v" USING btree ("version__status");
  CREATE INDEX "_daily_quotes_v_created_at_idx" ON "_daily_quotes_v" USING btree ("created_at");
  CREATE INDEX "_daily_quotes_v_updated_at_idx" ON "_daily_quotes_v" USING btree ("updated_at");
  CREATE INDEX "_daily_quotes_v_snapshot_idx" ON "_daily_quotes_v" USING btree ("snapshot");
  CREATE INDEX "_daily_quotes_v_published_locale_idx" ON "_daily_quotes_v" USING btree ("published_locale");
  CREATE INDEX "_daily_quotes_v_latest_idx" ON "_daily_quotes_v" USING btree ("latest");
  CREATE INDEX "_daily_quotes_v_autosave_idx" ON "_daily_quotes_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_daily_quotes_v_locales_locale_parent_id_unique" ON "_daily_quotes_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_daily_quotes_v_locales_parent_id_idx" ON "_daily_quotes_v_locales" USING btree ("_parent_id");
  CREATE INDEX "works_seed_key_idx" ON "works" USING btree ("seed_key");
  CREATE INDEX "works_updated_at_idx" ON "works" USING btree ("updated_at");
  CREATE INDEX "works_created_at_idx" ON "works" USING btree ("created_at");
  CREATE INDEX "works_deleted_at_idx" ON "works" USING btree ("deleted_at");
  CREATE INDEX "works__status_idx" ON "works" USING btree ("_status");
  CREATE INDEX "works_search_text_idx" ON "works_locales" USING btree ("search_text","_locale");
  CREATE UNIQUE INDEX "works_locales_locale_parent_id_unique" ON "works_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "works_locales_parent_id_idx" ON "works_locales" USING btree ("_parent_id");
  CREATE INDEX "_works_v_parent_idx" ON "_works_v" USING btree ("parent_id");
  CREATE INDEX "_works_v_version_version_seed_key_idx" ON "_works_v" USING btree ("version_seed_key");
  CREATE INDEX "_works_v_version_version_updated_at_idx" ON "_works_v" USING btree ("version_updated_at");
  CREATE INDEX "_works_v_version_version_created_at_idx" ON "_works_v" USING btree ("version_created_at");
  CREATE INDEX "_works_v_version_version_deleted_at_idx" ON "_works_v" USING btree ("version_deleted_at");
  CREATE INDEX "_works_v_version_version__status_idx" ON "_works_v" USING btree ("version__status");
  CREATE INDEX "_works_v_created_at_idx" ON "_works_v" USING btree ("created_at");
  CREATE INDEX "_works_v_updated_at_idx" ON "_works_v" USING btree ("updated_at");
  CREATE INDEX "_works_v_snapshot_idx" ON "_works_v" USING btree ("snapshot");
  CREATE INDEX "_works_v_published_locale_idx" ON "_works_v" USING btree ("published_locale");
  CREATE INDEX "_works_v_latest_idx" ON "_works_v" USING btree ("latest");
  CREATE INDEX "_works_v_autosave_idx" ON "_works_v" USING btree ("autosave");
  CREATE INDEX "_works_v_version_version_search_text_idx" ON "_works_v_locales" USING btree ("version_search_text","_locale");
  CREATE UNIQUE INDEX "_works_v_locales_locale_parent_id_unique" ON "_works_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_works_v_locales_parent_id_idx" ON "_works_v_locales" USING btree ("_parent_id");
  CREATE INDEX "madrasas_services_order_idx" ON "madrasas_services" USING btree ("_order");
  CREATE INDEX "madrasas_services_parent_id_idx" ON "madrasas_services" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "madrasas_services_locales_locale_parent_id_unique" ON "madrasas_services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "madrasas_services_locales_parent_id_idx" ON "madrasas_services_locales" USING btree ("_parent_id");
  CREATE INDEX "madrasas_previous_slugs_order_idx" ON "madrasas_previous_slugs" USING btree ("_order");
  CREATE INDEX "madrasas_previous_slugs_parent_id_idx" ON "madrasas_previous_slugs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "madrasas_slug_idx" ON "madrasas" USING btree ("slug");
  CREATE INDEX "madrasas_updated_at_idx" ON "madrasas" USING btree ("updated_at");
  CREATE INDEX "madrasas_created_at_idx" ON "madrasas" USING btree ("created_at");
  CREATE INDEX "madrasas_deleted_at_idx" ON "madrasas" USING btree ("deleted_at");
  CREATE INDEX "madrasas__status_idx" ON "madrasas" USING btree ("_status");
  CREATE INDEX "madrasas_search_text_idx" ON "madrasas_locales" USING btree ("search_text","_locale");
  CREATE INDEX "madrasas_meta_meta_image_idx" ON "madrasas_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "madrasas_locales_locale_parent_id_unique" ON "madrasas_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "madrasas_locales_parent_id_idx" ON "madrasas_locales" USING btree ("_parent_id");
  CREATE INDEX "madrasas_rels_order_idx" ON "madrasas_rels" USING btree ("order");
  CREATE INDEX "madrasas_rels_parent_idx" ON "madrasas_rels" USING btree ("parent_id");
  CREATE INDEX "madrasas_rels_path_idx" ON "madrasas_rels" USING btree ("path");
  CREATE INDEX "madrasas_rels_media_id_idx" ON "madrasas_rels" USING btree ("media_id");
  CREATE INDEX "_madrasas_v_version_services_order_idx" ON "_madrasas_v_version_services" USING btree ("_order");
  CREATE INDEX "_madrasas_v_version_services_parent_id_idx" ON "_madrasas_v_version_services" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_madrasas_v_version_services_locales_locale_parent_id_unique" ON "_madrasas_v_version_services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_madrasas_v_version_services_locales_parent_id_idx" ON "_madrasas_v_version_services_locales" USING btree ("_parent_id");
  CREATE INDEX "_madrasas_v_version_previous_slugs_order_idx" ON "_madrasas_v_version_previous_slugs" USING btree ("_order");
  CREATE INDEX "_madrasas_v_version_previous_slugs_parent_id_idx" ON "_madrasas_v_version_previous_slugs" USING btree ("_parent_id");
  CREATE INDEX "_madrasas_v_parent_idx" ON "_madrasas_v" USING btree ("parent_id");
  CREATE INDEX "_madrasas_v_version_version_slug_idx" ON "_madrasas_v" USING btree ("version_slug");
  CREATE INDEX "_madrasas_v_version_version_updated_at_idx" ON "_madrasas_v" USING btree ("version_updated_at");
  CREATE INDEX "_madrasas_v_version_version_created_at_idx" ON "_madrasas_v" USING btree ("version_created_at");
  CREATE INDEX "_madrasas_v_version_version_deleted_at_idx" ON "_madrasas_v" USING btree ("version_deleted_at");
  CREATE INDEX "_madrasas_v_version_version__status_idx" ON "_madrasas_v" USING btree ("version__status");
  CREATE INDEX "_madrasas_v_created_at_idx" ON "_madrasas_v" USING btree ("created_at");
  CREATE INDEX "_madrasas_v_updated_at_idx" ON "_madrasas_v" USING btree ("updated_at");
  CREATE INDEX "_madrasas_v_snapshot_idx" ON "_madrasas_v" USING btree ("snapshot");
  CREATE INDEX "_madrasas_v_published_locale_idx" ON "_madrasas_v" USING btree ("published_locale");
  CREATE INDEX "_madrasas_v_latest_idx" ON "_madrasas_v" USING btree ("latest");
  CREATE INDEX "_madrasas_v_autosave_idx" ON "_madrasas_v" USING btree ("autosave");
  CREATE INDEX "_madrasas_v_version_version_search_text_idx" ON "_madrasas_v_locales" USING btree ("version_search_text","_locale");
  CREATE INDEX "_madrasas_v_version_meta_version_meta_image_idx" ON "_madrasas_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_madrasas_v_locales_locale_parent_id_unique" ON "_madrasas_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_madrasas_v_locales_parent_id_idx" ON "_madrasas_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_madrasas_v_rels_order_idx" ON "_madrasas_v_rels" USING btree ("order");
  CREATE INDEX "_madrasas_v_rels_parent_idx" ON "_madrasas_v_rels" USING btree ("parent_id");
  CREATE INDEX "_madrasas_v_rels_path_idx" ON "_madrasas_v_rels" USING btree ("path");
  CREATE INDEX "_madrasas_v_rels_media_id_idx" ON "_madrasas_v_rels" USING btree ("media_id");
  CREATE UNIQUE INDEX "registration_programs_key_idx" ON "registration_programs" USING btree ("key");
  CREATE INDEX "registration_programs_image_idx" ON "registration_programs" USING btree ("image_id");
  CREATE INDEX "registration_programs_default_contact_idx" ON "registration_programs" USING btree ("default_contact_id");
  CREATE INDEX "registration_programs_updated_at_idx" ON "registration_programs" USING btree ("updated_at");
  CREATE INDEX "registration_programs_created_at_idx" ON "registration_programs" USING btree ("created_at");
  CREATE INDEX "registration_programs_deleted_at_idx" ON "registration_programs" USING btree ("deleted_at");
  CREATE INDEX "registration_programs__status_idx" ON "registration_programs" USING btree ("_status");
  CREATE UNIQUE INDEX "registration_programs_locales_locale_parent_id_unique" ON "registration_programs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "registration_programs_locales_parent_id_idx" ON "registration_programs_locales" USING btree ("_parent_id");
  CREATE INDEX "_registration_programs_v_parent_idx" ON "_registration_programs_v" USING btree ("parent_id");
  CREATE INDEX "_registration_programs_v_version_version_key_idx" ON "_registration_programs_v" USING btree ("version_key");
  CREATE INDEX "_registration_programs_v_version_version_image_idx" ON "_registration_programs_v" USING btree ("version_image_id");
  CREATE INDEX "_registration_programs_v_version_version_default_contact_idx" ON "_registration_programs_v" USING btree ("version_default_contact_id");
  CREATE INDEX "_registration_programs_v_version_version_updated_at_idx" ON "_registration_programs_v" USING btree ("version_updated_at");
  CREATE INDEX "_registration_programs_v_version_version_created_at_idx" ON "_registration_programs_v" USING btree ("version_created_at");
  CREATE INDEX "_registration_programs_v_version_version_deleted_at_idx" ON "_registration_programs_v" USING btree ("version_deleted_at");
  CREATE INDEX "_registration_programs_v_version_version__status_idx" ON "_registration_programs_v" USING btree ("version__status");
  CREATE INDEX "_registration_programs_v_created_at_idx" ON "_registration_programs_v" USING btree ("created_at");
  CREATE INDEX "_registration_programs_v_updated_at_idx" ON "_registration_programs_v" USING btree ("updated_at");
  CREATE INDEX "_registration_programs_v_snapshot_idx" ON "_registration_programs_v" USING btree ("snapshot");
  CREATE INDEX "_registration_programs_v_published_locale_idx" ON "_registration_programs_v" USING btree ("published_locale");
  CREATE INDEX "_registration_programs_v_latest_idx" ON "_registration_programs_v" USING btree ("latest");
  CREATE INDEX "_registration_programs_v_autosave_idx" ON "_registration_programs_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_registration_programs_v_locales_locale_parent_id_unique" ON "_registration_programs_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_registration_programs_v_locales_parent_id_idx" ON "_registration_programs_v_locales" USING btree ("_parent_id");
  CREATE INDEX "contact_points_regions_order_idx" ON "contact_points_regions" USING btree ("order");
  CREATE INDEX "contact_points_regions_parent_idx" ON "contact_points_regions" USING btree ("parent_id");
  CREATE INDEX "contact_points_seed_key_idx" ON "contact_points" USING btree ("seed_key");
  CREATE INDEX "contact_points_updated_at_idx" ON "contact_points" USING btree ("updated_at");
  CREATE INDEX "contact_points_created_at_idx" ON "contact_points" USING btree ("created_at");
  CREATE INDEX "contact_points_deleted_at_idx" ON "contact_points" USING btree ("deleted_at");
  CREATE INDEX "contact_points__status_idx" ON "contact_points" USING btree ("_status");
  CREATE UNIQUE INDEX "contact_points_locales_locale_parent_id_unique" ON "contact_points_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "contact_points_locales_parent_id_idx" ON "contact_points_locales" USING btree ("_parent_id");
  CREATE INDEX "contact_points_rels_order_idx" ON "contact_points_rels" USING btree ("order");
  CREATE INDEX "contact_points_rels_parent_idx" ON "contact_points_rels" USING btree ("parent_id");
  CREATE INDEX "contact_points_rels_path_idx" ON "contact_points_rels" USING btree ("path");
  CREATE INDEX "contact_points_rels_registration_programs_id_idx" ON "contact_points_rels" USING btree ("registration_programs_id");
  CREATE INDEX "_contact_points_v_version_regions_order_idx" ON "_contact_points_v_version_regions" USING btree ("order");
  CREATE INDEX "_contact_points_v_version_regions_parent_idx" ON "_contact_points_v_version_regions" USING btree ("parent_id");
  CREATE INDEX "_contact_points_v_parent_idx" ON "_contact_points_v" USING btree ("parent_id");
  CREATE INDEX "_contact_points_v_version_version_seed_key_idx" ON "_contact_points_v" USING btree ("version_seed_key");
  CREATE INDEX "_contact_points_v_version_version_updated_at_idx" ON "_contact_points_v" USING btree ("version_updated_at");
  CREATE INDEX "_contact_points_v_version_version_created_at_idx" ON "_contact_points_v" USING btree ("version_created_at");
  CREATE INDEX "_contact_points_v_version_version_deleted_at_idx" ON "_contact_points_v" USING btree ("version_deleted_at");
  CREATE INDEX "_contact_points_v_version_version__status_idx" ON "_contact_points_v" USING btree ("version__status");
  CREATE INDEX "_contact_points_v_created_at_idx" ON "_contact_points_v" USING btree ("created_at");
  CREATE INDEX "_contact_points_v_updated_at_idx" ON "_contact_points_v" USING btree ("updated_at");
  CREATE INDEX "_contact_points_v_snapshot_idx" ON "_contact_points_v" USING btree ("snapshot");
  CREATE INDEX "_contact_points_v_published_locale_idx" ON "_contact_points_v" USING btree ("published_locale");
  CREATE INDEX "_contact_points_v_latest_idx" ON "_contact_points_v" USING btree ("latest");
  CREATE INDEX "_contact_points_v_autosave_idx" ON "_contact_points_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_contact_points_v_locales_locale_parent_id_unique" ON "_contact_points_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_contact_points_v_locales_parent_id_idx" ON "_contact_points_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_contact_points_v_rels_order_idx" ON "_contact_points_v_rels" USING btree ("order");
  CREATE INDEX "_contact_points_v_rels_parent_idx" ON "_contact_points_v_rels" USING btree ("parent_id");
  CREATE INDEX "_contact_points_v_rels_path_idx" ON "_contact_points_v_rels" USING btree ("path");
  CREATE INDEX "_contact_points_v_rels_registration_programs_id_idx" ON "_contact_points_v_rels" USING btree ("registration_programs_id");
  CREATE INDEX "board_members_photo_idx" ON "board_members" USING btree ("photo_id");
  CREATE INDEX "board_members_seed_key_idx" ON "board_members" USING btree ("seed_key");
  CREATE INDEX "board_members_updated_at_idx" ON "board_members" USING btree ("updated_at");
  CREATE INDEX "board_members_created_at_idx" ON "board_members" USING btree ("created_at");
  CREATE INDEX "board_members_deleted_at_idx" ON "board_members" USING btree ("deleted_at");
  CREATE INDEX "board_members__status_idx" ON "board_members" USING btree ("_status");
  CREATE UNIQUE INDEX "board_members_locales_locale_parent_id_unique" ON "board_members_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "board_members_locales_parent_id_idx" ON "board_members_locales" USING btree ("_parent_id");
  CREATE INDEX "_board_members_v_parent_idx" ON "_board_members_v" USING btree ("parent_id");
  CREATE INDEX "_board_members_v_version_version_photo_idx" ON "_board_members_v" USING btree ("version_photo_id");
  CREATE INDEX "_board_members_v_version_version_seed_key_idx" ON "_board_members_v" USING btree ("version_seed_key");
  CREATE INDEX "_board_members_v_version_version_updated_at_idx" ON "_board_members_v" USING btree ("version_updated_at");
  CREATE INDEX "_board_members_v_version_version_created_at_idx" ON "_board_members_v" USING btree ("version_created_at");
  CREATE INDEX "_board_members_v_version_version_deleted_at_idx" ON "_board_members_v" USING btree ("version_deleted_at");
  CREATE INDEX "_board_members_v_version_version__status_idx" ON "_board_members_v" USING btree ("version__status");
  CREATE INDEX "_board_members_v_created_at_idx" ON "_board_members_v" USING btree ("created_at");
  CREATE INDEX "_board_members_v_updated_at_idx" ON "_board_members_v" USING btree ("updated_at");
  CREATE INDEX "_board_members_v_snapshot_idx" ON "_board_members_v" USING btree ("snapshot");
  CREATE INDEX "_board_members_v_published_locale_idx" ON "_board_members_v" USING btree ("published_locale");
  CREATE INDEX "_board_members_v_latest_idx" ON "_board_members_v" USING btree ("latest");
  CREATE INDEX "_board_members_v_autosave_idx" ON "_board_members_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_board_members_v_locales_locale_parent_id_unique" ON "_board_members_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_board_members_v_locales_parent_id_idx" ON "_board_members_v_locales" USING btree ("_parent_id");
  CREATE INDEX "media_seed_key_idx" ON "media" USING btree ("seed_key");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE INDEX "media_deleted_at_idx" ON "media" USING btree ("deleted_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_wide_sizes_wide_filename_idx" ON "media" USING btree ("sizes_wide_filename");
  CREATE INDEX "media_sizes_og_sizes_og_filename_idx" ON "media" USING btree ("sizes_og_filename");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "ui_texts_key_idx" ON "ui_texts" USING btree ("key");
  CREATE INDEX "ui_texts_updated_at_idx" ON "ui_texts" USING btree ("updated_at");
  CREATE INDEX "ui_texts_created_at_idx" ON "ui_texts" USING btree ("created_at");
  CREATE INDEX "ui_texts_deleted_at_idx" ON "ui_texts" USING btree ("deleted_at");
  CREATE INDEX "ui_texts__status_idx" ON "ui_texts" USING btree ("_status");
  CREATE UNIQUE INDEX "ui_texts_locales_locale_parent_id_unique" ON "ui_texts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "ui_texts_locales_parent_id_idx" ON "ui_texts_locales" USING btree ("_parent_id");
  CREATE INDEX "_ui_texts_v_parent_idx" ON "_ui_texts_v" USING btree ("parent_id");
  CREATE INDEX "_ui_texts_v_version_version_key_idx" ON "_ui_texts_v" USING btree ("version_key");
  CREATE INDEX "_ui_texts_v_version_version_updated_at_idx" ON "_ui_texts_v" USING btree ("version_updated_at");
  CREATE INDEX "_ui_texts_v_version_version_created_at_idx" ON "_ui_texts_v" USING btree ("version_created_at");
  CREATE INDEX "_ui_texts_v_version_version_deleted_at_idx" ON "_ui_texts_v" USING btree ("version_deleted_at");
  CREATE INDEX "_ui_texts_v_version_version__status_idx" ON "_ui_texts_v" USING btree ("version__status");
  CREATE INDEX "_ui_texts_v_created_at_idx" ON "_ui_texts_v" USING btree ("created_at");
  CREATE INDEX "_ui_texts_v_updated_at_idx" ON "_ui_texts_v" USING btree ("updated_at");
  CREATE INDEX "_ui_texts_v_snapshot_idx" ON "_ui_texts_v" USING btree ("snapshot");
  CREATE INDEX "_ui_texts_v_published_locale_idx" ON "_ui_texts_v" USING btree ("published_locale");
  CREATE INDEX "_ui_texts_v_latest_idx" ON "_ui_texts_v" USING btree ("latest");
  CREATE INDEX "_ui_texts_v_autosave_idx" ON "_ui_texts_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_ui_texts_v_locales_locale_parent_id_unique" ON "_ui_texts_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_ui_texts_v_locales_parent_id_idx" ON "_ui_texts_v_locales" USING btree ("_parent_id");
  CREATE INDEX "users_languages_order_idx" ON "users_languages" USING btree ("order");
  CREATE INDEX "users_languages_parent_idx" ON "users_languages" USING btree ("parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "audit_logs_action_idx" ON "audit_logs" USING btree ("action");
  CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity");
  CREATE INDEX "audit_logs_doc_id_idx" ON "audit_logs" USING btree ("doc_id");
  CREATE INDEX "audit_logs_user_idx" ON "audit_logs" USING btree ("user_id");
  CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
  CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
  CREATE INDEX "entity_docId_idx" ON "audit_logs" USING btree ("entity","doc_id");
  CREATE INDEX "site_checks_findings_order_idx" ON "site_checks_findings" USING btree ("_order");
  CREATE INDEX "site_checks_findings_parent_id_idx" ON "site_checks_findings" USING btree ("_parent_id");
  CREATE INDEX "site_checks_started_at_idx" ON "site_checks" USING btree ("started_at");
  CREATE INDEX "site_checks_result_idx" ON "site_checks" USING btree ("result");
  CREATE INDEX "site_checks_updated_at_idx" ON "site_checks" USING btree ("updated_at");
  CREATE INDEX "site_checks_created_at_idx" ON "site_checks" USING btree ("created_at");
  CREATE INDEX "prayer_times_date_idx" ON "prayer_times" USING btree ("date");
  CREATE INDEX "prayer_times_updated_at_idx" ON "prayer_times" USING btree ("updated_at");
  CREATE INDEX "prayer_times_created_at_idx" ON "prayer_times" USING btree ("created_at");
  CREATE UNIQUE INDEX "place_date_idx" ON "prayer_times" USING btree ("place","date");
  CREATE UNIQUE INDEX "push_subscriptions_endpoint_idx" ON "push_subscriptions" USING btree ("endpoint");
  CREATE INDEX "push_subscriptions_updated_at_idx" ON "push_subscriptions" USING btree ("updated_at");
  CREATE INDEX "push_subscriptions_created_at_idx" ON "push_subscriptions" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_announcements_id_idx" ON "payload_locked_documents_rels" USING btree ("announcements_id");
  CREATE INDEX "payload_locked_documents_rels_lessons_id_idx" ON "payload_locked_documents_rels" USING btree ("lessons_id");
  CREATE INDEX "payload_locked_documents_rels_calendar_notes_id_idx" ON "payload_locked_documents_rels" USING btree ("calendar_notes_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_daily_quotes_id_idx" ON "payload_locked_documents_rels" USING btree ("daily_quotes_id");
  CREATE INDEX "payload_locked_documents_rels_works_id_idx" ON "payload_locked_documents_rels" USING btree ("works_id");
  CREATE INDEX "payload_locked_documents_rels_madrasas_id_idx" ON "payload_locked_documents_rels" USING btree ("madrasas_id");
  CREATE INDEX "payload_locked_documents_rels_registration_programs_id_idx" ON "payload_locked_documents_rels" USING btree ("registration_programs_id");
  CREATE INDEX "payload_locked_documents_rels_contact_points_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_points_id");
  CREATE INDEX "payload_locked_documents_rels_board_members_id_idx" ON "payload_locked_documents_rels" USING btree ("board_members_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_ui_texts_id_idx" ON "payload_locked_documents_rels" USING btree ("ui_texts_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_prayer_times_id_idx" ON "payload_locked_documents_rels" USING btree ("prayer_times_id");
  CREATE INDEX "payload_locked_documents_rels_push_subscriptions_id_idx" ON "payload_locked_documents_rels" USING btree ("push_subscriptions_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "site_settings_visiting_hours_order_idx" ON "site_settings_visiting_hours" USING btree ("_order");
  CREATE INDEX "site_settings_visiting_hours_parent_id_idx" ON "site_settings_visiting_hours" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_visiting_hours_locales_locale_parent_id_unique" ON "site_settings_visiting_hours_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_visiting_hours_locales_parent_id_idx" ON "site_settings_visiting_hours_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_faq_order_idx" ON "site_settings_faq" USING btree ("_order");
  CREATE INDEX "site_settings_faq_parent_id_idx" ON "site_settings_faq" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_faq_locales_locale_parent_id_unique" ON "site_settings_faq_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_faq_locales_parent_id_idx" ON "site_settings_faq_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_headquarters_idx" ON "site_settings" USING btree ("headquarters_id");
  CREATE INDEX "site_settings__status_idx" ON "site_settings" USING btree ("_status");
  CREATE UNIQUE INDEX "site_settings_locales_locale_parent_id_unique" ON "site_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_locales_parent_id_idx" ON "site_settings_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_version_visiting_hours_order_idx" ON "_site_settings_v_version_visiting_hours" USING btree ("_order");
  CREATE INDEX "_site_settings_v_version_visiting_hours_parent_id_idx" ON "_site_settings_v_version_visiting_hours" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_site_settings_v_version_visiting_hours_locales_locale_paren" ON "_site_settings_v_version_visiting_hours_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_settings_v_version_visiting_hours_locales_parent_i_idx" ON "_site_settings_v_version_visiting_hours_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_version_faq_order_idx" ON "_site_settings_v_version_faq" USING btree ("_order");
  CREATE INDEX "_site_settings_v_version_faq_parent_id_idx" ON "_site_settings_v_version_faq" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_site_settings_v_version_faq_locales_locale_parent_id_unique" ON "_site_settings_v_version_faq_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_settings_v_version_faq_locales_parent_id_idx" ON "_site_settings_v_version_faq_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_version_version_headquarters_idx" ON "_site_settings_v" USING btree ("version_headquarters_id");
  CREATE INDEX "_site_settings_v_version_version__status_idx" ON "_site_settings_v" USING btree ("version__status");
  CREATE INDEX "_site_settings_v_created_at_idx" ON "_site_settings_v" USING btree ("created_at");
  CREATE INDEX "_site_settings_v_updated_at_idx" ON "_site_settings_v" USING btree ("updated_at");
  CREATE INDEX "_site_settings_v_snapshot_idx" ON "_site_settings_v" USING btree ("snapshot");
  CREATE INDEX "_site_settings_v_published_locale_idx" ON "_site_settings_v" USING btree ("published_locale");
  CREATE INDEX "_site_settings_v_latest_idx" ON "_site_settings_v" USING btree ("latest");
  CREATE INDEX "_site_settings_v_autosave_idx" ON "_site_settings_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_site_settings_v_locales_locale_parent_id_unique" ON "_site_settings_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_settings_v_locales_parent_id_idx" ON "_site_settings_v_locales" USING btree ("_parent_id");
  CREATE INDEX "appearance_home_sections_order_idx" ON "appearance_home_sections" USING btree ("_order");
  CREATE INDEX "appearance_home_sections_parent_id_idx" ON "appearance_home_sections" USING btree ("_parent_id");
  CREATE INDEX "appearance_footer_links_about_order_idx" ON "appearance_footer_links_about" USING btree ("_order");
  CREATE INDEX "appearance_footer_links_about_parent_id_idx" ON "appearance_footer_links_about" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "appearance_footer_links_about_locales_locale_parent_id_uniqu" ON "appearance_footer_links_about_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "appearance_footer_links_about_locales_parent_id_idx" ON "appearance_footer_links_about_locales" USING btree ("_parent_id");
  CREATE INDEX "appearance_footer_links_programs_order_idx" ON "appearance_footer_links_programs" USING btree ("_order");
  CREATE INDEX "appearance_footer_links_programs_parent_id_idx" ON "appearance_footer_links_programs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "appearance_footer_links_programs_locales_locale_parent_id_un" ON "appearance_footer_links_programs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "appearance_footer_links_programs_locales_parent_id_idx" ON "appearance_footer_links_programs_locales" USING btree ("_parent_id");
  CREATE INDEX "appearance_logo_idx" ON "appearance" USING btree ("logo_id");
  CREATE INDEX "appearance_app_icon_idx" ON "appearance" USING btree ("app_icon_id");
  CREATE INDEX "appearance_share_image_idx" ON "appearance" USING btree ("share_image_id");
  CREATE INDEX "appearance_hero_hero_image_idx" ON "appearance" USING btree ("hero_image_id");
  CREATE INDEX "appearance_page_images_about_hero_page_images_about_hero_idx" ON "appearance" USING btree ("page_images_about_hero_image_id");
  CREATE INDEX "appearance_page_images_programs_hero_page_images_program_idx" ON "appearance" USING btree ("page_images_programs_hero_image_id");
  CREATE INDEX "appearance_page_images_madrasas_hero_page_images_madrasa_idx" ON "appearance" USING btree ("page_images_madrasas_hero_image_id");
  CREATE INDEX "appearance_page_images_registration_hero_page_images_reg_idx" ON "appearance" USING btree ("page_images_registration_hero_image_id");
  CREATE INDEX "appearance_page_images_risale_image_page_images_risale_i_idx" ON "appearance" USING btree ("page_images_risale_image_image_id");
  CREATE INDEX "appearance_page_images_home_lessons_image_page_images_ho_idx" ON "appearance" USING btree ("page_images_home_lessons_image_image_id");
  CREATE INDEX "appearance_page_images_film_image_page_images_film_image_idx" ON "appearance" USING btree ("page_images_film_image_image_id");
  CREATE INDEX "appearance_page_images_band_image_page_images_band_image_idx" ON "appearance" USING btree ("page_images_band_image_image_id");
  CREATE INDEX "appearance_page_images_registration_cta_image_page_image_idx" ON "appearance" USING btree ("page_images_registration_cta_image_image_id");
  CREATE INDEX "appearance__status_idx" ON "appearance" USING btree ("_status");
  CREATE UNIQUE INDEX "appearance_locales_locale_parent_id_unique" ON "appearance_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "appearance_locales_parent_id_idx" ON "appearance_locales" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_home_sections_order_idx" ON "_appearance_v_version_home_sections" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_home_sections_parent_id_idx" ON "_appearance_v_version_home_sections" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_footer_links_about_order_idx" ON "_appearance_v_version_footer_links_about" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_footer_links_about_parent_id_idx" ON "_appearance_v_version_footer_links_about" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_appearance_v_version_footer_links_about_locales_locale_pare" ON "_appearance_v_version_footer_links_about_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_appearance_v_version_footer_links_about_locales_parent__idx" ON "_appearance_v_version_footer_links_about_locales" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_footer_links_programs_order_idx" ON "_appearance_v_version_footer_links_programs" USING btree ("_order");
  CREATE INDEX "_appearance_v_version_footer_links_programs_parent_id_idx" ON "_appearance_v_version_footer_links_programs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_appearance_v_version_footer_links_programs_locales_locale_p" ON "_appearance_v_version_footer_links_programs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_appearance_v_version_footer_links_programs_locales_pare_idx" ON "_appearance_v_version_footer_links_programs_locales" USING btree ("_parent_id");
  CREATE INDEX "_appearance_v_version_version_logo_idx" ON "_appearance_v" USING btree ("version_logo_id");
  CREATE INDEX "_appearance_v_version_version_app_icon_idx" ON "_appearance_v" USING btree ("version_app_icon_id");
  CREATE INDEX "_appearance_v_version_version_share_image_idx" ON "_appearance_v" USING btree ("version_share_image_id");
  CREATE INDEX "_appearance_v_version_hero_version_hero_image_idx" ON "_appearance_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_appearance_v_version_page_images_about_hero_version_pag_idx" ON "_appearance_v" USING btree ("version_page_images_about_hero_image_id");
  CREATE INDEX "_appearance_v_version_page_images_programs_hero_version__idx" ON "_appearance_v" USING btree ("version_page_images_programs_hero_image_id");
  CREATE INDEX "_appearance_v_version_page_images_madrasas_hero_version__idx" ON "_appearance_v" USING btree ("version_page_images_madrasas_hero_image_id");
  CREATE INDEX "_appearance_v_version_page_images_registration_hero_vers_idx" ON "_appearance_v" USING btree ("version_page_images_registration_hero_image_id");
  CREATE INDEX "_appearance_v_version_page_images_risale_image_version_p_idx" ON "_appearance_v" USING btree ("version_page_images_risale_image_image_id");
  CREATE INDEX "_appearance_v_version_page_images_home_lessons_image_ver_idx" ON "_appearance_v" USING btree ("version_page_images_home_lessons_image_image_id");
  CREATE INDEX "_appearance_v_version_page_images_film_image_version_pag_idx" ON "_appearance_v" USING btree ("version_page_images_film_image_image_id");
  CREATE INDEX "_appearance_v_version_page_images_band_image_version_pag_idx" ON "_appearance_v" USING btree ("version_page_images_band_image_image_id");
  CREATE INDEX "_appearance_v_version_page_images_registration_cta_image_idx" ON "_appearance_v" USING btree ("version_page_images_registration_cta_image_image_id");
  CREATE INDEX "_appearance_v_version_version__status_idx" ON "_appearance_v" USING btree ("version__status");
  CREATE INDEX "_appearance_v_created_at_idx" ON "_appearance_v" USING btree ("created_at");
  CREATE INDEX "_appearance_v_updated_at_idx" ON "_appearance_v" USING btree ("updated_at");
  CREATE INDEX "_appearance_v_snapshot_idx" ON "_appearance_v" USING btree ("snapshot");
  CREATE INDEX "_appearance_v_published_locale_idx" ON "_appearance_v" USING btree ("published_locale");
  CREATE INDEX "_appearance_v_latest_idx" ON "_appearance_v" USING btree ("latest");
  CREATE INDEX "_appearance_v_autosave_idx" ON "_appearance_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_appearance_v_locales_locale_parent_id_unique" ON "_appearance_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_appearance_v_locales_parent_id_idx" ON "_appearance_v_locales" USING btree ("_parent_id");
  CREATE INDEX "admin_settings__status_idx" ON "admin_settings" USING btree ("_status");
  CREATE UNIQUE INDEX "admin_settings_locales_locale_parent_id_unique" ON "admin_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "admin_settings_locales_parent_id_idx" ON "admin_settings_locales" USING btree ("_parent_id");
  CREATE INDEX "_admin_settings_v_version_version__status_idx" ON "_admin_settings_v" USING btree ("version__status");
  CREATE INDEX "_admin_settings_v_created_at_idx" ON "_admin_settings_v" USING btree ("created_at");
  CREATE INDEX "_admin_settings_v_updated_at_idx" ON "_admin_settings_v" USING btree ("updated_at");
  CREATE INDEX "_admin_settings_v_snapshot_idx" ON "_admin_settings_v" USING btree ("snapshot");
  CREATE INDEX "_admin_settings_v_published_locale_idx" ON "_admin_settings_v" USING btree ("published_locale");
  CREATE INDEX "_admin_settings_v_latest_idx" ON "_admin_settings_v" USING btree ("latest");
  CREATE INDEX "_admin_settings_v_autosave_idx" ON "_admin_settings_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_admin_settings_v_locales_locale_parent_id_unique" ON "_admin_settings_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_admin_settings_v_locales_parent_id_idx" ON "_admin_settings_v_locales" USING btree ("_parent_id");
  CREATE INDEX "about_page_milestones_order_idx" ON "about_page_milestones" USING btree ("_order");
  CREATE INDEX "about_page_milestones_parent_id_idx" ON "about_page_milestones" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "about_page_milestones_locales_locale_parent_id_unique" ON "about_page_milestones_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "about_page_milestones_locales_parent_id_idx" ON "about_page_milestones_locales" USING btree ("_parent_id");
  CREATE INDEX "about_page_principles_order_idx" ON "about_page_principles" USING btree ("_order");
  CREATE INDEX "about_page_principles_parent_id_idx" ON "about_page_principles" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "about_page_principles_locales_locale_parent_id_unique" ON "about_page_principles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "about_page_principles_locales_parent_id_idx" ON "about_page_principles_locales" USING btree ("_parent_id");
  CREATE INDEX "about_page_services_order_idx" ON "about_page_services" USING btree ("_order");
  CREATE INDEX "about_page_services_parent_id_idx" ON "about_page_services" USING btree ("_parent_id");
  CREATE INDEX "about_page_services_image_idx" ON "about_page_services" USING btree ("image_id");
  CREATE UNIQUE INDEX "about_page_services_locales_locale_parent_id_unique" ON "about_page_services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "about_page_services_locales_parent_id_idx" ON "about_page_services_locales" USING btree ("_parent_id");
  CREATE INDEX "about_page__status_idx" ON "about_page" USING btree ("_status");
  CREATE INDEX "about_page_meta_meta_image_idx" ON "about_page_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "about_page_locales_locale_parent_id_unique" ON "about_page_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "about_page_locales_parent_id_idx" ON "about_page_locales" USING btree ("_parent_id");
  CREATE INDEX "_about_page_v_version_milestones_order_idx" ON "_about_page_v_version_milestones" USING btree ("_order");
  CREATE INDEX "_about_page_v_version_milestones_parent_id_idx" ON "_about_page_v_version_milestones" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_about_page_v_version_milestones_locales_locale_parent_id_un" ON "_about_page_v_version_milestones_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_about_page_v_version_milestones_locales_parent_id_idx" ON "_about_page_v_version_milestones_locales" USING btree ("_parent_id");
  CREATE INDEX "_about_page_v_version_principles_order_idx" ON "_about_page_v_version_principles" USING btree ("_order");
  CREATE INDEX "_about_page_v_version_principles_parent_id_idx" ON "_about_page_v_version_principles" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_about_page_v_version_principles_locales_locale_parent_id_un" ON "_about_page_v_version_principles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_about_page_v_version_principles_locales_parent_id_idx" ON "_about_page_v_version_principles_locales" USING btree ("_parent_id");
  CREATE INDEX "_about_page_v_version_services_order_idx" ON "_about_page_v_version_services" USING btree ("_order");
  CREATE INDEX "_about_page_v_version_services_parent_id_idx" ON "_about_page_v_version_services" USING btree ("_parent_id");
  CREATE INDEX "_about_page_v_version_services_image_idx" ON "_about_page_v_version_services" USING btree ("image_id");
  CREATE UNIQUE INDEX "_about_page_v_version_services_locales_locale_parent_id_uniq" ON "_about_page_v_version_services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_about_page_v_version_services_locales_parent_id_idx" ON "_about_page_v_version_services_locales" USING btree ("_parent_id");
  CREATE INDEX "_about_page_v_version_version__status_idx" ON "_about_page_v" USING btree ("version__status");
  CREATE INDEX "_about_page_v_created_at_idx" ON "_about_page_v" USING btree ("created_at");
  CREATE INDEX "_about_page_v_updated_at_idx" ON "_about_page_v" USING btree ("updated_at");
  CREATE INDEX "_about_page_v_snapshot_idx" ON "_about_page_v" USING btree ("snapshot");
  CREATE INDEX "_about_page_v_published_locale_idx" ON "_about_page_v" USING btree ("published_locale");
  CREATE INDEX "_about_page_v_latest_idx" ON "_about_page_v" USING btree ("latest");
  CREATE INDEX "_about_page_v_autosave_idx" ON "_about_page_v" USING btree ("autosave");
  CREATE INDEX "_about_page_v_version_meta_version_meta_image_idx" ON "_about_page_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_about_page_v_locales_locale_parent_id_unique" ON "_about_page_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_about_page_v_locales_parent_id_idx" ON "_about_page_v_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page_facts_order_idx" ON "risale_page_facts" USING btree ("_order");
  CREATE INDEX "risale_page_facts_parent_id_idx" ON "risale_page_facts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "risale_page_facts_locales_locale_parent_id_unique" ON "risale_page_facts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_facts_locales_parent_id_idx" ON "risale_page_facts_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page_topics_order_idx" ON "risale_page_topics" USING btree ("_order");
  CREATE INDEX "risale_page_topics_parent_id_idx" ON "risale_page_topics" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "risale_page_topics_locales_locale_parent_id_unique" ON "risale_page_topics_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_topics_locales_parent_id_idx" ON "risale_page_topics_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page_life_events_order_idx" ON "risale_page_life_events" USING btree ("_order");
  CREATE INDEX "risale_page_life_events_parent_id_idx" ON "risale_page_life_events" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "risale_page_life_events_locales_locale_parent_id_unique" ON "risale_page_life_events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_life_events_locales_parent_id_idx" ON "risale_page_life_events_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page_history_order_idx" ON "risale_page_history" USING btree ("_order");
  CREATE INDEX "risale_page_history_parent_id_idx" ON "risale_page_history" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "risale_page_history_locales_locale_parent_id_unique" ON "risale_page_history_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_history_locales_parent_id_idx" ON "risale_page_history_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page_join_steps_order_idx" ON "risale_page_join_steps" USING btree ("_order");
  CREATE INDEX "risale_page_join_steps_parent_id_idx" ON "risale_page_join_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "risale_page_join_steps_locales_locale_parent_id_unique" ON "risale_page_join_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_join_steps_locales_parent_id_idx" ON "risale_page_join_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "risale_page__status_idx" ON "risale_page" USING btree ("_status");
  CREATE INDEX "risale_page_meta_meta_image_idx" ON "risale_page_locales" USING btree ("meta_image_id","_locale");
  CREATE UNIQUE INDEX "risale_page_locales_locale_parent_id_unique" ON "risale_page_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "risale_page_locales_parent_id_idx" ON "risale_page_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_facts_order_idx" ON "_risale_page_v_version_facts" USING btree ("_order");
  CREATE INDEX "_risale_page_v_version_facts_parent_id_idx" ON "_risale_page_v_version_facts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_risale_page_v_version_facts_locales_locale_parent_id_unique" ON "_risale_page_v_version_facts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_version_facts_locales_parent_id_idx" ON "_risale_page_v_version_facts_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_topics_order_idx" ON "_risale_page_v_version_topics" USING btree ("_order");
  CREATE INDEX "_risale_page_v_version_topics_parent_id_idx" ON "_risale_page_v_version_topics" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_risale_page_v_version_topics_locales_locale_parent_id_uniqu" ON "_risale_page_v_version_topics_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_version_topics_locales_parent_id_idx" ON "_risale_page_v_version_topics_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_life_events_order_idx" ON "_risale_page_v_version_life_events" USING btree ("_order");
  CREATE INDEX "_risale_page_v_version_life_events_parent_id_idx" ON "_risale_page_v_version_life_events" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_risale_page_v_version_life_events_locales_locale_parent_id_" ON "_risale_page_v_version_life_events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_version_life_events_locales_parent_id_idx" ON "_risale_page_v_version_life_events_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_history_order_idx" ON "_risale_page_v_version_history" USING btree ("_order");
  CREATE INDEX "_risale_page_v_version_history_parent_id_idx" ON "_risale_page_v_version_history" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_risale_page_v_version_history_locales_locale_parent_id_uniq" ON "_risale_page_v_version_history_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_version_history_locales_parent_id_idx" ON "_risale_page_v_version_history_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_join_steps_order_idx" ON "_risale_page_v_version_join_steps" USING btree ("_order");
  CREATE INDEX "_risale_page_v_version_join_steps_parent_id_idx" ON "_risale_page_v_version_join_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_risale_page_v_version_join_steps_locales_locale_parent_id_u" ON "_risale_page_v_version_join_steps_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_version_join_steps_locales_parent_id_idx" ON "_risale_page_v_version_join_steps_locales" USING btree ("_parent_id");
  CREATE INDEX "_risale_page_v_version_version__status_idx" ON "_risale_page_v" USING btree ("version__status");
  CREATE INDEX "_risale_page_v_created_at_idx" ON "_risale_page_v" USING btree ("created_at");
  CREATE INDEX "_risale_page_v_updated_at_idx" ON "_risale_page_v" USING btree ("updated_at");
  CREATE INDEX "_risale_page_v_snapshot_idx" ON "_risale_page_v" USING btree ("snapshot");
  CREATE INDEX "_risale_page_v_published_locale_idx" ON "_risale_page_v" USING btree ("published_locale");
  CREATE INDEX "_risale_page_v_latest_idx" ON "_risale_page_v" USING btree ("latest");
  CREATE INDEX "_risale_page_v_autosave_idx" ON "_risale_page_v" USING btree ("autosave");
  CREATE INDEX "_risale_page_v_version_meta_version_meta_image_idx" ON "_risale_page_v_locales" USING btree ("version_meta_image_id","_locale");
  CREATE UNIQUE INDEX "_risale_page_v_locales_locale_parent_id_unique" ON "_risale_page_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_risale_page_v_locales_parent_id_idx" ON "_risale_page_v_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "announcements_previous_slugs" CASCADE;
  DROP TABLE "announcements" CASCADE;
  DROP TABLE "announcements_locales" CASCADE;
  DROP TABLE "announcements_rels" CASCADE;
  DROP TABLE "_announcements_v_version_previous_slugs" CASCADE;
  DROP TABLE "_announcements_v" CASCADE;
  DROP TABLE "_announcements_v_locales" CASCADE;
  DROP TABLE "_announcements_v_rels" CASCADE;
  DROP TABLE "lessons_exceptions" CASCADE;
  DROP TABLE "lessons_exceptions_locales" CASCADE;
  DROP TABLE "lessons_previous_slugs" CASCADE;
  DROP TABLE "lessons" CASCADE;
  DROP TABLE "lessons_locales" CASCADE;
  DROP TABLE "_lessons_v_version_exceptions" CASCADE;
  DROP TABLE "_lessons_v_version_exceptions_locales" CASCADE;
  DROP TABLE "_lessons_v_version_previous_slugs" CASCADE;
  DROP TABLE "_lessons_v" CASCADE;
  DROP TABLE "_lessons_v_locales" CASCADE;
  DROP TABLE "calendar_notes" CASCADE;
  DROP TABLE "calendar_notes_locales" CASCADE;
  DROP TABLE "_calendar_notes_v" CASCADE;
  DROP TABLE "_calendar_notes_v_locales" CASCADE;
  DROP TABLE "pages_blocks_page_hero_buttons" CASCADE;
  DROP TABLE "pages_blocks_page_hero_buttons_locales" CASCADE;
  DROP TABLE "pages_blocks_page_hero" CASCADE;
  DROP TABLE "pages_blocks_page_hero_locales" CASCADE;
  DROP TABLE "pages_blocks_rich_text" CASCADE;
  DROP TABLE "pages_blocks_rich_text_locales" CASCADE;
  DROP TABLE "pages_blocks_image_text" CASCADE;
  DROP TABLE "pages_blocks_image_text_locales" CASCADE;
  DROP TABLE "pages_blocks_cards_items" CASCADE;
  DROP TABLE "pages_blocks_cards_items_locales" CASCADE;
  DROP TABLE "pages_blocks_cards" CASCADE;
  DROP TABLE "pages_blocks_cards_locales" CASCADE;
  DROP TABLE "pages_blocks_steps_items" CASCADE;
  DROP TABLE "pages_blocks_steps_items_locales" CASCADE;
  DROP TABLE "pages_blocks_steps" CASCADE;
  DROP TABLE "pages_blocks_steps_locales" CASCADE;
  DROP TABLE "pages_blocks_faq_items" CASCADE;
  DROP TABLE "pages_blocks_faq_items_locales" CASCADE;
  DROP TABLE "pages_blocks_faq" CASCADE;
  DROP TABLE "pages_blocks_faq_locales" CASCADE;
  DROP TABLE "pages_blocks_call_to_action" CASCADE;
  DROP TABLE "pages_blocks_call_to_action_locales" CASCADE;
  DROP TABLE "pages_blocks_quote" CASCADE;
  DROP TABLE "pages_blocks_quote_locales" CASCADE;
  DROP TABLE "pages_blocks_contact_box" CASCADE;
  DROP TABLE "pages_blocks_contact_box_locales" CASCADE;
  DROP TABLE "pages_blocks_lesson_list" CASCADE;
  DROP TABLE "pages_blocks_lesson_list_locales" CASCADE;
  DROP TABLE "pages_blocks_announcement_list" CASCADE;
  DROP TABLE "pages_blocks_announcement_list_locales" CASCADE;
  DROP TABLE "pages_previous_slugs" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "pages_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_page_hero_buttons" CASCADE;
  DROP TABLE "_pages_v_blocks_page_hero_buttons_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_page_hero" CASCADE;
  DROP TABLE "_pages_v_blocks_page_hero_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_rich_text" CASCADE;
  DROP TABLE "_pages_v_blocks_rich_text_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_image_text" CASCADE;
  DROP TABLE "_pages_v_blocks_image_text_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_cards_items" CASCADE;
  DROP TABLE "_pages_v_blocks_cards_items_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_cards" CASCADE;
  DROP TABLE "_pages_v_blocks_cards_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_steps_items" CASCADE;
  DROP TABLE "_pages_v_blocks_steps_items_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_steps" CASCADE;
  DROP TABLE "_pages_v_blocks_steps_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_faq_items" CASCADE;
  DROP TABLE "_pages_v_blocks_faq_items_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_faq" CASCADE;
  DROP TABLE "_pages_v_blocks_faq_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_call_to_action" CASCADE;
  DROP TABLE "_pages_v_blocks_call_to_action_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_quote" CASCADE;
  DROP TABLE "_pages_v_blocks_quote_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_contact_box" CASCADE;
  DROP TABLE "_pages_v_blocks_contact_box_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_lesson_list" CASCADE;
  DROP TABLE "_pages_v_blocks_lesson_list_locales" CASCADE;
  DROP TABLE "_pages_v_blocks_announcement_list" CASCADE;
  DROP TABLE "_pages_v_blocks_announcement_list_locales" CASCADE;
  DROP TABLE "_pages_v_version_previous_slugs" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "_pages_v_locales" CASCADE;
  DROP TABLE "daily_quotes" CASCADE;
  DROP TABLE "daily_quotes_locales" CASCADE;
  DROP TABLE "_daily_quotes_v" CASCADE;
  DROP TABLE "_daily_quotes_v_locales" CASCADE;
  DROP TABLE "works" CASCADE;
  DROP TABLE "works_locales" CASCADE;
  DROP TABLE "_works_v" CASCADE;
  DROP TABLE "_works_v_locales" CASCADE;
  DROP TABLE "madrasas_services" CASCADE;
  DROP TABLE "madrasas_services_locales" CASCADE;
  DROP TABLE "madrasas_previous_slugs" CASCADE;
  DROP TABLE "madrasas" CASCADE;
  DROP TABLE "madrasas_locales" CASCADE;
  DROP TABLE "madrasas_rels" CASCADE;
  DROP TABLE "_madrasas_v_version_services" CASCADE;
  DROP TABLE "_madrasas_v_version_services_locales" CASCADE;
  DROP TABLE "_madrasas_v_version_previous_slugs" CASCADE;
  DROP TABLE "_madrasas_v" CASCADE;
  DROP TABLE "_madrasas_v_locales" CASCADE;
  DROP TABLE "_madrasas_v_rels" CASCADE;
  DROP TABLE "registration_programs" CASCADE;
  DROP TABLE "registration_programs_locales" CASCADE;
  DROP TABLE "_registration_programs_v" CASCADE;
  DROP TABLE "_registration_programs_v_locales" CASCADE;
  DROP TABLE "contact_points_regions" CASCADE;
  DROP TABLE "contact_points" CASCADE;
  DROP TABLE "contact_points_locales" CASCADE;
  DROP TABLE "contact_points_rels" CASCADE;
  DROP TABLE "_contact_points_v_version_regions" CASCADE;
  DROP TABLE "_contact_points_v" CASCADE;
  DROP TABLE "_contact_points_v_locales" CASCADE;
  DROP TABLE "_contact_points_v_rels" CASCADE;
  DROP TABLE "board_members" CASCADE;
  DROP TABLE "board_members_locales" CASCADE;
  DROP TABLE "_board_members_v" CASCADE;
  DROP TABLE "_board_members_v_locales" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  DROP TABLE "ui_texts" CASCADE;
  DROP TABLE "ui_texts_locales" CASCADE;
  DROP TABLE "_ui_texts_v" CASCADE;
  DROP TABLE "_ui_texts_v_locales" CASCADE;
  DROP TABLE "users_languages" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "audit_logs" CASCADE;
  DROP TABLE "site_checks_findings" CASCADE;
  DROP TABLE "site_checks" CASCADE;
  DROP TABLE "prayer_times" CASCADE;
  DROP TABLE "push_subscriptions" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings_visiting_hours" CASCADE;
  DROP TABLE "site_settings_visiting_hours_locales" CASCADE;
  DROP TABLE "site_settings_faq" CASCADE;
  DROP TABLE "site_settings_faq_locales" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "site_settings_locales" CASCADE;
  DROP TABLE "_site_settings_v_version_visiting_hours" CASCADE;
  DROP TABLE "_site_settings_v_version_visiting_hours_locales" CASCADE;
  DROP TABLE "_site_settings_v_version_faq" CASCADE;
  DROP TABLE "_site_settings_v_version_faq_locales" CASCADE;
  DROP TABLE "_site_settings_v" CASCADE;
  DROP TABLE "_site_settings_v_locales" CASCADE;
  DROP TABLE "appearance_home_sections" CASCADE;
  DROP TABLE "appearance_footer_links_about" CASCADE;
  DROP TABLE "appearance_footer_links_about_locales" CASCADE;
  DROP TABLE "appearance_footer_links_programs" CASCADE;
  DROP TABLE "appearance_footer_links_programs_locales" CASCADE;
  DROP TABLE "appearance" CASCADE;
  DROP TABLE "appearance_locales" CASCADE;
  DROP TABLE "_appearance_v_version_home_sections" CASCADE;
  DROP TABLE "_appearance_v_version_footer_links_about" CASCADE;
  DROP TABLE "_appearance_v_version_footer_links_about_locales" CASCADE;
  DROP TABLE "_appearance_v_version_footer_links_programs" CASCADE;
  DROP TABLE "_appearance_v_version_footer_links_programs_locales" CASCADE;
  DROP TABLE "_appearance_v" CASCADE;
  DROP TABLE "_appearance_v_locales" CASCADE;
  DROP TABLE "admin_settings" CASCADE;
  DROP TABLE "admin_settings_locales" CASCADE;
  DROP TABLE "_admin_settings_v" CASCADE;
  DROP TABLE "_admin_settings_v_locales" CASCADE;
  DROP TABLE "about_page_milestones" CASCADE;
  DROP TABLE "about_page_milestones_locales" CASCADE;
  DROP TABLE "about_page_principles" CASCADE;
  DROP TABLE "about_page_principles_locales" CASCADE;
  DROP TABLE "about_page_services" CASCADE;
  DROP TABLE "about_page_services_locales" CASCADE;
  DROP TABLE "about_page" CASCADE;
  DROP TABLE "about_page_locales" CASCADE;
  DROP TABLE "_about_page_v_version_milestones" CASCADE;
  DROP TABLE "_about_page_v_version_milestones_locales" CASCADE;
  DROP TABLE "_about_page_v_version_principles" CASCADE;
  DROP TABLE "_about_page_v_version_principles_locales" CASCADE;
  DROP TABLE "_about_page_v_version_services" CASCADE;
  DROP TABLE "_about_page_v_version_services_locales" CASCADE;
  DROP TABLE "_about_page_v" CASCADE;
  DROP TABLE "_about_page_v_locales" CASCADE;
  DROP TABLE "risale_page_facts" CASCADE;
  DROP TABLE "risale_page_facts_locales" CASCADE;
  DROP TABLE "risale_page_topics" CASCADE;
  DROP TABLE "risale_page_topics_locales" CASCADE;
  DROP TABLE "risale_page_life_events" CASCADE;
  DROP TABLE "risale_page_life_events_locales" CASCADE;
  DROP TABLE "risale_page_history" CASCADE;
  DROP TABLE "risale_page_history_locales" CASCADE;
  DROP TABLE "risale_page_join_steps" CASCADE;
  DROP TABLE "risale_page_join_steps_locales" CASCADE;
  DROP TABLE "risale_page" CASCADE;
  DROP TABLE "risale_page_locales" CASCADE;
  DROP TABLE "_risale_page_v_version_facts" CASCADE;
  DROP TABLE "_risale_page_v_version_facts_locales" CASCADE;
  DROP TABLE "_risale_page_v_version_topics" CASCADE;
  DROP TABLE "_risale_page_v_version_topics_locales" CASCADE;
  DROP TABLE "_risale_page_v_version_life_events" CASCADE;
  DROP TABLE "_risale_page_v_version_life_events_locales" CASCADE;
  DROP TABLE "_risale_page_v_version_history" CASCADE;
  DROP TABLE "_risale_page_v_version_history_locales" CASCADE;
  DROP TABLE "_risale_page_v_version_join_steps" CASCADE;
  DROP TABLE "_risale_page_v_version_join_steps_locales" CASCADE;
  DROP TABLE "_risale_page_v" CASCADE;
  DROP TABLE "_risale_page_v_locales" CASCADE;
  DROP TABLE "system_status" CASCADE;
  DROP TABLE "payload_jobs_stats" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_announcements_category";
  DROP TYPE "public"."enum_announcements_review_status";
  DROP TYPE "public"."enum_announcements_status";
  DROP TYPE "public"."enum_announcements_translation_status";
  DROP TYPE "public"."enum__announcements_v_version_category";
  DROP TYPE "public"."enum__announcements_v_version_review_status";
  DROP TYPE "public"."enum__announcements_v_version_status";
  DROP TYPE "public"."enum__announcements_v_published_locale";
  DROP TYPE "public"."enum__announcements_v_version_translation_status";
  DROP TYPE "public"."enum_lessons_exceptions_status";
  DROP TYPE "public"."enum_lessons_type";
  DROP TYPE "public"."enum_lessons_period";
  DROP TYPE "public"."enum_lessons_day";
  DROP TYPE "public"."enum_lessons_review_status";
  DROP TYPE "public"."enum_lessons_status";
  DROP TYPE "public"."enum_lessons_translation_status";
  DROP TYPE "public"."enum__lessons_v_version_exceptions_status";
  DROP TYPE "public"."enum__lessons_v_version_type";
  DROP TYPE "public"."enum__lessons_v_version_period";
  DROP TYPE "public"."enum__lessons_v_version_day";
  DROP TYPE "public"."enum__lessons_v_version_review_status";
  DROP TYPE "public"."enum__lessons_v_version_status";
  DROP TYPE "public"."enum__lessons_v_published_locale";
  DROP TYPE "public"."enum__lessons_v_version_translation_status";
  DROP TYPE "public"."enum_calendar_notes_review_status";
  DROP TYPE "public"."enum_calendar_notes_status";
  DROP TYPE "public"."enum__calendar_notes_v_version_review_status";
  DROP TYPE "public"."enum__calendar_notes_v_version_status";
  DROP TYPE "public"."enum__calendar_notes_v_published_locale";
  DROP TYPE "public"."enum_pages_blocks_page_hero_background";
  DROP TYPE "public"."enum_pages_blocks_image_text_image_side";
  DROP TYPE "public"."enum_pages_blocks_call_to_action_action";
  DROP TYPE "public"."enum_pages_blocks_lesson_list_type";
  DROP TYPE "public"."enum_pages_blocks_lesson_list_period";
  DROP TYPE "public"."enum_pages_blocks_announcement_list_category";
  DROP TYPE "public"."enum_pages_review_status";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum_pages_translation_status";
  DROP TYPE "public"."enum__pages_v_blocks_page_hero_background";
  DROP TYPE "public"."enum__pages_v_blocks_image_text_image_side";
  DROP TYPE "public"."enum__pages_v_blocks_call_to_action_action";
  DROP TYPE "public"."enum__pages_v_blocks_lesson_list_type";
  DROP TYPE "public"."enum__pages_v_blocks_lesson_list_period";
  DROP TYPE "public"."enum__pages_v_blocks_announcement_list_category";
  DROP TYPE "public"."enum__pages_v_version_review_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum__pages_v_published_locale";
  DROP TYPE "public"."enum__pages_v_version_translation_status";
  DROP TYPE "public"."enum_daily_quotes_kind";
  DROP TYPE "public"."enum_daily_quotes_review_status";
  DROP TYPE "public"."enum_daily_quotes_status";
  DROP TYPE "public"."enum__daily_quotes_v_version_kind";
  DROP TYPE "public"."enum__daily_quotes_v_version_review_status";
  DROP TYPE "public"."enum__daily_quotes_v_version_status";
  DROP TYPE "public"."enum__daily_quotes_v_published_locale";
  DROP TYPE "public"."enum_works_kind";
  DROP TYPE "public"."enum_works_audience_icon";
  DROP TYPE "public"."enum_works_cover_color";
  DROP TYPE "public"."enum_works_review_status";
  DROP TYPE "public"."enum_works_status";
  DROP TYPE "public"."enum_works_translation_status";
  DROP TYPE "public"."enum__works_v_version_kind";
  DROP TYPE "public"."enum__works_v_version_audience_icon";
  DROP TYPE "public"."enum__works_v_version_cover_color";
  DROP TYPE "public"."enum__works_v_version_review_status";
  DROP TYPE "public"."enum__works_v_version_status";
  DROP TYPE "public"."enum__works_v_published_locale";
  DROP TYPE "public"."enum__works_v_version_translation_status";
  DROP TYPE "public"."enum_madrasas_district";
  DROP TYPE "public"."enum_madrasas_review_status";
  DROP TYPE "public"."enum_madrasas_status";
  DROP TYPE "public"."enum_madrasas_translation_status";
  DROP TYPE "public"."enum__madrasas_v_version_district";
  DROP TYPE "public"."enum__madrasas_v_version_review_status";
  DROP TYPE "public"."enum__madrasas_v_version_status";
  DROP TYPE "public"."enum__madrasas_v_published_locale";
  DROP TYPE "public"."enum__madrasas_v_version_translation_status";
  DROP TYPE "public"."enum_registration_programs_key";
  DROP TYPE "public"."enum_registration_programs_kayit_durumu";
  DROP TYPE "public"."enum_registration_programs_status_tone";
  DROP TYPE "public"."enum_registration_programs_review_status";
  DROP TYPE "public"."enum_registration_programs_status";
  DROP TYPE "public"."enum__registration_programs_v_version_key";
  DROP TYPE "public"."enum__registration_programs_v_version_status_tone";
  DROP TYPE "public"."enum__registration_programs_v_version_review_status";
  DROP TYPE "public"."enum__registration_programs_v_version_status";
  DROP TYPE "public"."enum__registration_programs_v_published_locale";
  DROP TYPE "public"."enum_contact_points_regions";
  DROP TYPE "public"."enum_contact_points_review_status";
  DROP TYPE "public"."enum_contact_points_status";
  DROP TYPE "public"."enum__contact_points_v_version_regions";
  DROP TYPE "public"."enum__contact_points_v_version_review_status";
  DROP TYPE "public"."enum__contact_points_v_version_status";
  DROP TYPE "public"."enum__contact_points_v_published_locale";
  DROP TYPE "public"."enum_board_members_review_status";
  DROP TYPE "public"."enum_board_members_status";
  DROP TYPE "public"."enum__board_members_v_version_review_status";
  DROP TYPE "public"."enum__board_members_v_version_status";
  DROP TYPE "public"."enum__board_members_v_published_locale";
  DROP TYPE "public"."enum_ui_texts_review_status";
  DROP TYPE "public"."enum_ui_texts_status";
  DROP TYPE "public"."enum__ui_texts_v_version_review_status";
  DROP TYPE "public"."enum__ui_texts_v_version_status";
  DROP TYPE "public"."enum__ui_texts_v_published_locale";
  DROP TYPE "public"."enum_users_languages";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_audit_logs_action";
  DROP TYPE "public"."enum_audit_logs_entity_type";
  DROP TYPE "public"."enum_site_checks_findings_level";
  DROP TYPE "public"."enum_site_checks_result";
  DROP TYPE "public"."enum_prayer_times_place";
  DROP TYPE "public"."enum_prayer_times_source";
  DROP TYPE "public"."enum_push_subscriptions_locale";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  DROP TYPE "public"."enum_site_settings_review_status";
  DROP TYPE "public"."enum_site_settings_status";
  DROP TYPE "public"."enum_site_settings_translation_status";
  DROP TYPE "public"."enum__site_settings_v_version_review_status";
  DROP TYPE "public"."enum__site_settings_v_version_status";
  DROP TYPE "public"."enum__site_settings_v_published_locale";
  DROP TYPE "public"."enum__site_settings_v_version_translation_status";
  DROP TYPE "public"."enum_appearance_home_sections_section";
  DROP TYPE "public"."enum_appearance_theme";
  DROP TYPE "public"."enum_appearance_hero_tone";
  DROP TYPE "public"."enum_appearance_hero_position";
  DROP TYPE "public"."enum_yuva_hakkinda_konum";
  DROP TYPE "public"."enum_yuva_programlar_konum";
  DROP TYPE "public"."enum_yuva_medreseler_konum";
  DROP TYPE "public"."enum_yuva_kayit_konum";
  DROP TYPE "public"."enum_yuva_risale_konum";
  DROP TYPE "public"."enum_yuva_dersler_konum";
  DROP TYPE "public"."enum_yuva_film_konum";
  DROP TYPE "public"."enum_yuva_bant_konum";
  DROP TYPE "public"."enum_yuva_kayitcta_konum";
  DROP TYPE "public"."enum_appearance_review_status";
  DROP TYPE "public"."enum_appearance_status";
  DROP TYPE "public"."enum_appearance_translation_status";
  DROP TYPE "public"."enum__appearance_v_version_home_sections_section";
  DROP TYPE "public"."enum__appearance_v_version_theme";
  DROP TYPE "public"."enum__appearance_v_version_hero_tone";
  DROP TYPE "public"."enum__appearance_v_version_hero_position";
  DROP TYPE "public"."enum__appearance_v_version_review_status";
  DROP TYPE "public"."enum__appearance_v_version_status";
  DROP TYPE "public"."enum__appearance_v_published_locale";
  DROP TYPE "public"."enum__appearance_v_version_translation_status";
  DROP TYPE "public"."enum_admin_settings_review_status";
  DROP TYPE "public"."enum_admin_settings_status";
  DROP TYPE "public"."enum_admin_settings_translation_status";
  DROP TYPE "public"."enum__admin_settings_v_version_review_status";
  DROP TYPE "public"."enum__admin_settings_v_version_status";
  DROP TYPE "public"."enum__admin_settings_v_published_locale";
  DROP TYPE "public"."enum__admin_settings_v_version_translation_status";
  DROP TYPE "public"."enum_about_page_principles_icon";
  DROP TYPE "public"."enum_about_page_review_status";
  DROP TYPE "public"."enum_about_page_status";
  DROP TYPE "public"."enum_about_page_translation_status";
  DROP TYPE "public"."enum__about_page_v_version_principles_icon";
  DROP TYPE "public"."enum__about_page_v_version_review_status";
  DROP TYPE "public"."enum__about_page_v_version_status";
  DROP TYPE "public"."enum__about_page_v_published_locale";
  DROP TYPE "public"."enum__about_page_v_version_translation_status";
  DROP TYPE "public"."enum_risale_page_facts_icon";
  DROP TYPE "public"."enum_risale_page_topics_icon";
  DROP TYPE "public"."enum_risale_page_history_icon";
  DROP TYPE "public"."enum_risale_page_review_status";
  DROP TYPE "public"."enum_risale_page_status";
  DROP TYPE "public"."enum_risale_page_translation_status";
  DROP TYPE "public"."enum__risale_page_v_version_facts_icon";
  DROP TYPE "public"."enum__risale_page_v_version_topics_icon";
  DROP TYPE "public"."enum__risale_page_v_version_history_icon";
  DROP TYPE "public"."enum__risale_page_v_version_review_status";
  DROP TYPE "public"."enum__risale_page_v_version_status";
  DROP TYPE "public"."enum__risale_page_v_published_locale";
  DROP TYPE "public"."enum__risale_page_v_version_translation_status";`)
}
