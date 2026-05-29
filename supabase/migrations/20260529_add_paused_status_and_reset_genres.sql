-- Migration: add 'paused' to books.status check and reset genres
-- Run this migration against your Supabase/Postgres database.

BEGIN;

-- 1) Update books.status constraint to include 'paused'
-- Drop the existing check constraint if it exists (name may vary)
ALTER TABLE public.books DROP CONSTRAINT IF EXISTS books_status_check;

-- Add a new check constraint allowing only the three statuses
ALTER TABLE public.books ADD CONSTRAINT books_status_check CHECK (
  status IN ('ongoing', 'completed', 'paused')
);

-- Ensure default is 'ongoing'
ALTER TABLE public.books ALTER COLUMN status SET DEFAULT 'ongoing';

-- 2) Reset genres table to canonical list
-- WARNING: this will remove existing genres and related book_genres links.
-- If you need to preserve associations, skip this section or backup first.

TRUNCATE TABLE public.book_genres CASCADE;
TRUNCATE TABLE public.genres RESTART IDENTITY CASCADE;

-- Insert canonical genres (names + simple slug)
INSERT INTO public.genres (id, name, slug) VALUES
  (gen_random_uuid(), 'Chinese Novel (Truyện Trung Quốc)', 'chinese-novel-truyen-trung-quoc'),
  (gen_random_uuid(), 'Korean Novel (Truyện Hàn Quốc)', 'korean-novel-truyen-han-quoc'),
  (gen_random_uuid(), 'English Novel (Truyện Âu Mỹ)', 'english-novel-truyen-au-my'),
  (gen_random_uuid(), 'Web Novel (Truyện mạng)', 'web-novel-truyen-mang'),
  (gen_random_uuid(), 'Fanfiction (Đồng nhân)', 'fanfiction-dong-nhan'),
  (gen_random_uuid(), 'One shot (Truyện ngắn 1 chương)', 'one-shot-truyen-ngan-1-chuong'),
  (gen_random_uuid(), 'Adapted to Anime', 'adapted-to-anime'),
  (gen_random_uuid(), 'Adapted to Drama CD', 'adapted-to-drama-cd'),
  (gen_random_uuid(), 'Adapted to Manga', 'adapted-to-manga'),
  (gen_random_uuid(), 'Adapted to Manhua', 'adapted-to-manhua'),
  (gen_random_uuid(), 'Adapted to Manhwa', 'adapted-to-manhwa'),
  (gen_random_uuid(), 'Shounen (Thiếu niên)', 'shounen-thieu-nien'),
  (gen_random_uuid(), 'Seinen (Thanh niên)', 'seinen-thanh-nien'),
  (gen_random_uuid(), 'Shoujo (Thiếu nữ)', 'shoujo-thieu-nu'),
  (gen_random_uuid(), 'Josei (Phụ nữ trưởng thành)', 'josei-phu-nu-truong-thanh'),
  (gen_random_uuid(), 'Female Protagonist (Nữ chính)', 'female-protagonist-nu-chinh'),
  (gen_random_uuid(), 'Fantasy (Kỳ ảo)', 'fantasy-ky-ao'),
  (gen_random_uuid(), 'Magic (Phép thuật)', 'magic-phep-thuat'),
  (gen_random_uuid(), 'Supernatural (Siêu nhiên)', 'supernatural-sieu-nhien'),
  (gen_random_uuid(), 'Super Power (Siêu năng lực)', 'super-power-sieu-nang-luc'),
  (gen_random_uuid(), 'Isekai (Xuyên không)', 'isekai-xuyen-khong'),
  (gen_random_uuid(), 'Game', 'game'),
  (gen_random_uuid(), 'Otome Game (Trò chơi hẹn hò cho nữ)', 'otome-game'),
  (gen_random_uuid(), 'Historical (Lịch sử)', 'historical-lich-su'),
  (gen_random_uuid(), 'Wuxia (Võ hiệp)', 'wuxia-vo-hiep'),
  (gen_random_uuid(), 'Xianxia (Tiên hiệp)', 'xianxia-tien-hiep'),
  (gen_random_uuid(), 'Military (Quân sự)', 'military-quan-su'),
  (gen_random_uuid(), 'Wars (Chiến tranh)', 'wars-chien-tranh'),
  (gen_random_uuid(), 'School Life (Học đường)', 'school-life-hoc-duong'),
  (gen_random_uuid(), 'Workplace (Công sở)', 'workplace-cong-so'),
  (gen_random_uuid(), 'Slice of Life (Đời thường)', 'slice-of-life'),
  (gen_random_uuid(), 'Slow Life (Cuộc sống chậm rãi)', 'slow-life'),
  (gen_random_uuid(), 'Science Fiction (Khoa học viễn tưởng)', 'science-fiction'),
  (gen_random_uuid(), 'Mecha (Robot/Giáp máy)', 'mecha'),
  (gen_random_uuid(), 'Action (Hành động)', 'action'),
  (gen_random_uuid(), 'Adventure (Phiêu lưu)', 'adventure'),
  (gen_random_uuid(), 'Martial Arts (Võ thuật)', 'martial-arts'),
  (gen_random_uuid(), 'Comedy (Hài hước)', 'comedy'),
  (gen_random_uuid(), 'Parody (Giễu nhại)', 'parody'),
  (gen_random_uuid(), 'Satire (Châm biếm)', 'satire'),
  (gen_random_uuid(), 'Misunderstanding (Hiểu lầm)', 'misunderstanding'),
  (gen_random_uuid(), 'Drama (Kịch tính)', 'drama'),
  (gen_random_uuid(), 'Psychological (Tâm lý)', 'psychological'),
  (gen_random_uuid(), 'Suspense (Hồi hộp)', 'suspense'),
  (gen_random_uuid(), 'Horror (Kinh dị)', 'horror'),
  (gen_random_uuid(), 'Mystery (Trinh thám/Bí ẩn)', 'mystery'),
  (gen_random_uuid(), 'Tragedy (Bi kịch)', 'tragedy'),
  (gen_random_uuid(), 'Character Growth (Phát triển nhân vật)', 'character-growth'),
  (gen_random_uuid(), 'Cooking (Ẩm thực)', 'cooking'),
  (gen_random_uuid(), 'Sports (Thể thao)', 'sports'),
  (gen_random_uuid(), 'Romance (Lãng mạn)', 'romance'),
  (gen_random_uuid(), 'Age Gap (Chênh lệch tuổi tác)', 'age-gap'),
  (gen_random_uuid(), 'Different Social Status (Khác biệt địa vị xã hội)', 'different-social-status'),
  (gen_random_uuid(), 'Harem (Một nam nhiều nữ)', 'harem'),
  (gen_random_uuid(), 'Reverse Harem (Một nữ nhiều nam)', 'reverse-harem'),
  (gen_random_uuid(), 'Boys Love', 'boys-love'),
  (gen_random_uuid(), 'Shounen ai (Tình cảm nhẹ nhàng)', 'shounen-ai'),
  (gen_random_uuid(), 'Yuri', 'yuri'),
  (gen_random_uuid(), 'Shoujo ai (Tình cảm nhẹ nhàng)', 'shoujo-ai'),
  (gen_random_uuid(), 'Yandere (Yêu cuồng loạn, chiếm hữu)', 'yandere');

COMMIT;

-- End migration
