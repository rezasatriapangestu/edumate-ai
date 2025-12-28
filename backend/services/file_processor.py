"""
EduMate AI - Multimodal File Processing Service
Handles extraction from images (OCR) and PDFs
"""

import os
from typing import Optional, Tuple
from pathlib import Path
import logging

# OCR and PDF libraries
try:
    import easyocr
    EASYOCR_AVAILABLE = True
except ImportError:
    EASYOCR_AVAILABLE = False
    logging.warning("EasyOCR not installed. Image processing will be disabled.")

try:
    import PyPDF2
    PYPDF2_AVAILABLE = True
except ImportError:
    PYPDF2_AVAILABLE = False
    logging.warning("PyPDF2 not installed. PDF processing will be disabled.")


# Initialize EasyOCR reader (lazy loading)
_ocr_reader = None


def get_ocr_reader():
    """Get or initialize EasyOCR reader (singleton pattern)"""
    global _ocr_reader
    if _ocr_reader is None and EASYOCR_AVAILABLE:
        try:
            # Initialize with English and Indonesian
            _ocr_reader = easyocr.Reader(['en', 'id'], gpu=False)
            logging.info("✅ EasyOCR reader initialized")
        except Exception as e:
            logging.error(f"❌ Failed to initialize EasyOCR: {e}")
            return None
    return _ocr_reader


def extract_text_from_image(file_path: str) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Extract text from image using EasyOCR
    
    Args:
        file_path: Path to image file
    
    Returns:
        Tuple of (success, extracted_text, error_message)
    """
    if not EASYOCR_AVAILABLE:
        return False, None, "EasyOCR is not installed"
    
    if not os.path.exists(file_path):
        return False, None, f"File not found: {file_path}"
    
    try:
        reader = get_ocr_reader()
        if reader is None:
            return False, None, "OCR reader initialization failed"
        
        # Perform OCR
        result = reader.readtext(file_path)
        
        # Extract text from result
        extracted_text = "\n".join([detection[1] for detection in result])
        
        if not extracted_text.strip():
            return False, None, "No text detected in image"
        
        logging.info(f"✅ Extracted {len(extracted_text)} characters from image")
        return True, extracted_text, None
    
    except Exception as e:
        logging.error(f"❌ Image OCR failed: {e}")
        return False, None, str(e)


def extract_text_from_pdf(file_path: str) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Extract text from PDF using PyPDF2
    
    Args:
        file_path: Path to PDF file
    
    Returns:
        Tuple of (success, extracted_text, error_message)
    """
    if not PYPDF2_AVAILABLE:
        return False, None, "PyPDF2 is not installed"
    
    if not os.path.exists(file_path):
        return False, None, f"File not found: {file_path}"
    
    try:
        extracted_text = ""
        
        with open(file_path, 'rb') as pdf_file:
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            num_pages = len(pdf_reader.pages)
            
            # Extract text from all pages
            for page_num in range(num_pages):
                page = pdf_reader.pages[page_num]
                page_text = page.extract_text()
                extracted_text += f"\n--- Page {page_num + 1} ---\n{page_text}\n"
        
        if not extracted_text.strip():
            return False, None, "No text found in PDF"
        
        logging.info(f"✅ Extracted {len(extracted_text)} characters from {num_pages} pages")
        return True, extracted_text, None
    
    except Exception as e:
        logging.error(f"❌ PDF extraction failed: {e}")
        return False, None, str(e)


def process_file(file_path: str) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Process file based on type and extract text
    
    Args:
        file_path: Path to uploaded file
    
    Returns:
        Tuple of (success, extracted_text, error_message)
    """
    if not os.path.exists(file_path):
        return False, None, f"File not found: {file_path}"
    
    # Get file extension
    file_ext = Path(file_path).suffix.lower()
    
    # Image files
    if file_ext in ['.jpg', '.jpeg', '.png', '.bmp', '.tiff', '.webp']:
        return extract_text_from_image(file_path)
    
    # PDF files
    elif file_ext == '.pdf':
        return extract_text_from_pdf(file_path)
    
    # Text files (direct read)
    elif file_ext in ['.txt', '.md', '.csv']:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                text = f.read()
            return True, text, None
        except Exception as e:
            return False, None, f"Failed to read text file: {e}"
    
    else:
        return False, None, f"Unsupported file type: {file_ext}"


def get_file_metadata(file_path: str) -> dict:
    """
    Get metadata about uploaded file
    
    Args:
        file_path: Path to file
    
    Returns:
        Dictionary with file metadata
    """
    if not os.path.exists(file_path):
        return {}
    
    path_obj = Path(file_path)
    file_size = os.path.getsize(file_path)
    
    return {
        "filename": path_obj.name,
        "extension": path_obj.suffix.lower(),
        "size_bytes": file_size,
        "size_kb": round(file_size / 1024, 2),
        "path": file_path
    }


def validate_file_upload(filename: str, max_size_mb: int = 10) -> Tuple[bool, Optional[str]]:
    """
    Validate uploaded file before processing
    
    Args:
        filename: Name of uploaded file
        max_size_mb: Maximum file size in MB
    
    Returns:
        Tuple of (is_valid, error_message)
    """
    allowed_extensions = {'.jpg', '.jpeg', '.png', '.bmp', '.pdf', '.txt', '.md'}
    
    file_ext = Path(filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        return False, f"File type {file_ext} not allowed. Allowed: {allowed_extensions}"
    
    return True, None
