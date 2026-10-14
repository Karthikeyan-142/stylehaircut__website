-- =============================================================================
-- V2__seed_data.sql - Seed Master Roles, Admin, Catalog, and Barbers
-- =============================================================================

-- 1. Seed Roles
INSERT INTO roles (id, name) VALUES (1, 'ROLE_CUSTOMER') ON DUPLICATE KEY UPDATE name=name;
INSERT INTO roles (id, name) VALUES (2, 'ROLE_ADMIN') ON DUPLICATE KEY UPDATE name=name;

-- 2. Seed Admin & Customer Users (BCrypt hash for 'Admin@123' and 'Client@123')
-- BCrypt of 'Admin@123': $2a$10$7Z8q2Uf79F1K0R1fR9J90.C76q83kXk7r4aQ0q65Y4C88219o8y/W
-- BCrypt of 'Client@123': $2a$10$J52oF9wV3aG4/3B8qE392u.9/tQjZlK5Wq9jB1tZqY7s9E0D4/Eey
INSERT INTO users (id, full_name, email, phone, password_hash, active) 
VALUES (1, 'Scissors Administrator', 'admin@scissorsbarbers.in', '+919876543210', '$2a$10$7Z8q2Uf79F1K0R1fR9J90.C76q83kXk7r4aQ0q65Y4C88219o8y/W', TRUE)
ON DUPLICATE KEY UPDATE full_name=full_name;

INSERT INTO users (id, full_name, email, phone, password_hash, active) 
VALUES (2, 'Rahul Sharma', 'client@example.com', '+919876543211', '$2a$10$J52oF9wV3aG4/3B8qE392u.9/tQjZlK5Wq9jB1tZqY7s9E0D4/Eey', TRUE)
ON DUPLICATE KEY UPDATE full_name=full_name;

-- Assign Admin and Customer roles
INSERT INTO user_roles (user_id, role_id) VALUES (1, 2) ON DUPLICATE KEY UPDATE role_id=role_id;
INSERT INTO user_roles (user_id, role_id) VALUES (2, 1) ON DUPLICATE KEY UPDATE role_id=role_id;

-- 3. Seed Salon Services (Authoritative pricing & durations)
INSERT INTO services (id, name, description, price, duration_minutes, active) VALUES
(1, 'Regular Haircut', 'Classic scissor work, clipper graduation, clean neckline shave, and styling product finish.', 150, 30, TRUE),
(2, 'Premium Haircut', 'Precision skin fade or tailored scissor cut, invigorating shampoo massage, hot towel treatment, and beard edge.', 250, 45, TRUE),
(3, 'Haircut and Beard Combo', 'Complete signature haircut paired with beard sculpt, straight razor contouring, hot oil treatment, and styling.', 350, 60, TRUE),
(4, 'Beard Trim', 'Precision beard shaping, neckline definition, razor line cleanup, and beard oil nourishment.', 100, 20, TRUE),
(5, 'Hair Wash and Styling', 'Deep scalp scrub shampoo, conditioning rinse, blow-dry styling, and premium matte clay finish.', 150, 30, TRUE),
(6, 'Hair Coloring', 'Natural grey blending, solid jet black monochrome tone, or subtle custom highlights using organic ammonia-free dye.', 500, 60, TRUE)
ON DUPLICATE KEY UPDATE price=VALUES(price), duration_minutes=VALUES(duration_minutes);

-- 4. Seed All 15 Required Hairstyles
INSERT INTO hairstyles (id, name, category, description, suitable_for, image_url, active) VALUES
(1, 'Low Fade', 'Fade Styles', 'Subtle taper starting just above the ears and neckline.', 'All hair types, oval/round faces', 'assets/images/low-fade.svg', TRUE),
(2, 'Mid Fade', 'Fade Styles', 'Balanced fade blending midway up the back and sides.', 'Straight or wavy hair, all face shapes', 'assets/images/mid-fade.svg', TRUE),
(3, 'High Fade', 'Fade Styles', 'Bold contrast starting high near the crown of the head.', 'Coarse or thick hair, square faces', 'assets/images/high-fade.svg', TRUE),
(4, 'Skin Fade', 'Fade Styles', 'Razor precision cut down to the bare skin on temples.', 'Athletic/modern profile, versatile', 'assets/images/skin-fade.svg', TRUE),
(5, 'Textured Crop', 'Short Hair', 'Short layered top with natural movement and blunt fringe.', 'Straight or wavy hair, high forehead', 'assets/images/textured-crop.svg', TRUE),
(6, 'Crew Cut', 'Classic Styles', 'Timeless military-inspired cut with slightly longer front.', 'Low maintenance, active lifestyle', 'assets/images/crew-cut.svg', TRUE),
(7, 'Undercut', 'Short Hair', 'High-contrast disconnection between short sides and long top.', 'Medium to long hair top, angular faces', 'assets/images/undercut.svg', TRUE),
(8, 'Modern Quiff', 'Medium Hair', 'Dynamic volume brushed upward and swept gently back.', 'Thick/wavy hair, round or square faces', 'assets/images/modern-quiff.svg', TRUE),
(9, 'Pompadour', 'Medium Hair', 'High-volume vintage classic styled high over forehead.', 'Medium hair, refined gentleman style', 'assets/images/pompadour.svg', TRUE),
(10, 'Buzz Cut', 'Short Hair', 'Ultra-clean, uniform length clipped short all around.', 'All face shapes, minimal maintenance', 'assets/images/buzz-cut.svg', TRUE),
(11, 'Classic Side Part', 'Classic Styles', 'Refined executive gentleman''s parted taper style.', 'Straight/wavy hair, professional setting', 'assets/images/classic-side-part.svg', TRUE),
(12, 'Slick Back', 'Medium Hair', 'Smooth high-shine pomade finish swept straight back.', 'Straight/wavy hair, evening and formal wear', 'assets/images/slick-back.svg', TRUE),
(13, 'Curly Top Fade', 'Fade Styles', 'Natural defined curls on top with clean skin taper.', 'Curly or coiled hair textures', 'assets/images/curly-top-fade.svg', TRUE),
(14, 'Taper Fade', 'Fade Styles', 'Gradual gradient at sideburns and nape leaving edges soft.', 'Classic gentlemen, corporate/versatile', 'assets/images/taper-fade.svg', TRUE),
(15, 'French Crop', 'Short Hair', 'Textured top with forward fringe and tight faded sides.', 'Receding hairline or sharp modern aesthetic', 'assets/images/french-crop.svg', TRUE)
ON DUPLICATE KEY UPDATE name=VALUES(name), category=VALUES(category);

-- 5. Seed Barbers
INSERT INTO barbers (id, name, experience_years, specialties, image_url, working_hours, active) VALUES
(1, 'Arjun Sharma', 12, 'Master Barber • Precision Fades & Beards', 'assets/images/barber-arjun.svg', '09:00 - 18:00', TRUE),
(2, 'Marcus Ray', 8, 'Senior Stylist • Modern Quiffs & Texture', 'assets/images/barber-marcus.svg', '10:00 - 19:00', TRUE),
(3, 'Dev Patel', 6, 'Fade Specialist • Skin Fades & Line-ups', 'assets/images/barber-dev.svg', '11:00 - 20:00', TRUE),
(4, 'Vikram Singh', 10, 'Classic Groomer • Scissor Cuts & Hot Towel', 'assets/images/barber-vikram.svg', '09:00 - 18:00', TRUE)
ON DUPLICATE KEY UPDATE name=VALUES(name);
