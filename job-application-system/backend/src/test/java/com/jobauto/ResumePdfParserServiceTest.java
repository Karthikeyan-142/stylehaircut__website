package com.jobauto;

import com.jobauto.exception.BadRequestException;
import com.jobauto.service.ResumePdfParserService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class ResumePdfParserServiceTest {

    private final ResumePdfParserService parser = new ResumePdfParserService();

    @Test
    void parsesGenuineResumePdfWithoutInventingSkills() throws Exception {
        byte[] pdfBytes = createSampleResumePdf(
                "Karthikeyan M",
                "karthik.test@example.com | +91 9876543210 | Salem, Tamil Nadu",
                "EDUCATION",
                "B.Tech in Artificial Intelligence and Data Science",
                "Velalar College of Engineering and Technology",
                "Graduation Year: 2026",
                "TECHNICAL SKILLS",
                "Java, SQL, OOPs, Python basics",
                "PROJECTS",
                "Automated Student Tracker in Java and MySQL",
                "CERTIFICATIONS",
                "Oracle Java Foundations"
        );

        ResumePdfParserService.ParsedResumeData data = parser.parsePdfBytes(pdfBytes);

        assertEquals("Karthikeyan M", data.fullName());
        assertEquals("karthik.test@example.com", data.email());
        assertEquals("9876543210", data.mobileNumber());
        assertEquals("+91", data.countryCode());
        assertEquals("Salem", data.currentCity());
        assertEquals("B.Tech", data.education());
        assertEquals("Artificial Intelligence and Data Science", data.specialization());
        assertTrue(data.collegeName().contains("Velalar College of Engineering and Technology"));
        assertEquals(2026, data.graduationYear());
        assertEquals(0.0, data.experienceYears());
        assertTrue(data.technicalSkills().contains("Java"));
        assertTrue(data.technicalSkills().contains("SQL"));
        assertTrue(data.technicalSkills().contains("OOPs"));
        assertTrue(data.technicalSkills().contains("Python"));
        assertFalse(data.technicalSkills().toLowerCase().contains("kubernetes"),
                "Parser must never invent skills not present in resume");
    }

    @Test
    void rejectsNonPdfBytes() {
        byte[] fakeBytes = "Not a PDF file".getBytes(StandardCharsets.UTF_8);
        assertThrows(BadRequestException.class, () -> parser.parsePdfBytes(fakeBytes));
    }

    private byte[] createSampleResumePdf(String... lines) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.setLeading(16f);
                cs.newLineAtOffset(50, 740);
                for (String line : lines) {
                    cs.showText(line);
                    cs.newLine();
                }
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
