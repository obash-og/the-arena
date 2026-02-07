"""
Image processing service for optimizing, resizing, and converting images.
"""
from PIL import Image
from io import BytesIO
from typing import Dict, Optional, BinaryIO
import logging

logger = logging.getLogger(__name__)


class ImageProcessor:
    """Service for processing and optimizing images"""
    
    # Image size configurations
    SIZES = {
        'thumbnail': 150,
        'small': 400,
        'medium': 800,
        'large': 1200,
    }
    
    # Quality settings
    QUALITY = 85  # JPEG/WebP quality (0-100)
    MIN_QUALITY = 80  # Minimum acceptable quality
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
    
    @staticmethod
    def compress_image(image_file: BinaryIO, quality: int = QUALITY) -> BytesIO:
        """
        Compress image while maintaining quality.
        
        Args:
            image_file: File-like object containing the image
            quality: JPEG quality (0-100), default 85
            
        Returns:
            BytesIO object containing compressed JPEG image
            
        Raises:
            ValueError: If image cannot be processed
        """
        try:
            # Open image
            img = Image.open(image_file)
            
            # Convert RGBA/LA/P to RGB if needed
            if img.mode in ('RGBA', 'LA', 'P'):
                # Create white background
                background = Image.new('RGB', img.size, (255, 255, 255))
                # Paste image with alpha channel as mask
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[-1])
                elif img.mode == 'P' and 'transparency' in img.info:
                    img = img.convert('RGBA')
                    background.paste(img, mask=img.split()[-1])
                else:
                    background.paste(img)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Compress and save to BytesIO
            output = BytesIO()
            img.save(output, format='JPEG', quality=quality, optimize=True)
            output.seek(0)
            
            logger.info(f"Compressed image to {len(output.getvalue())} bytes at quality {quality}")
            return output
            
        except Exception as e:
            logger.error(f"Error compressing image: {str(e)}")
            raise ValueError(f"Failed to compress image: {str(e)}")
    
    @staticmethod
    def generate_sizes(image_file: BinaryIO) -> Dict[str, BytesIO]:
        """
        Generate multiple sizes of an image.
        
        Args:
            image_file: File-like object containing the image
            
        Returns:
            Dictionary mapping size names to BytesIO objects containing resized images
            
        Raises:
            ValueError: If image cannot be processed
        """
        try:
            # Open image
            img = Image.open(image_file)
            original_width, original_height = img.size
            aspect_ratio = original_height / original_width
            
            # Convert to RGB if needed
            if img.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', img.size, (255, 255, 255))
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[-1])
                elif img.mode == 'P' and 'transparency' in img.info:
                    img = img.convert('RGBA')
                    background.paste(img, mask=img.split()[-1])
                else:
                    background.paste(img)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            sizes = {}
            for size_name, target_width in ImageProcessor.SIZES.items():
                # Don't upscale - skip if target is larger than original
                if target_width >= original_width:
                    logger.info(f"Skipping {size_name} ({target_width}px) - larger than original ({original_width}px)")
                    continue
                
                # Calculate target height maintaining aspect ratio
                target_height = int(target_width * aspect_ratio)
                
                # Create a copy and resize
                resized = img.copy()
                resized.thumbnail((target_width, target_height), Image.Resampling.LANCZOS)
                
                # Save as JPEG
                output = BytesIO()
                resized.save(output, format='JPEG', quality=ImageProcessor.QUALITY, optimize=True)
                output.seek(0)
                sizes[size_name] = output
                
                logger.info(f"Generated {size_name} size: {target_width}x{target_height}")
            
            return sizes
            
        except Exception as e:
            logger.error(f"Error generating image sizes: {str(e)}")
            raise ValueError(f"Failed to generate image sizes: {str(e)}")
    
    @staticmethod
    def convert_to_webp(image_file: BinaryIO, quality: int = QUALITY) -> BytesIO:
        """
        Convert image to WebP format.
        
        Args:
            image_file: File-like object containing the image
            quality: WebP quality (0-100), default 85
            
        Returns:
            BytesIO object containing WebP image
            
        Raises:
            ValueError: If image cannot be converted
        """
        try:
            # Open image
            img = Image.open(image_file)
            
            # Convert to WebP
            output = BytesIO()
            img.save(output, format='WEBP', quality=quality, method=6)
            output.seek(0)
            
            logger.info(f"Converted image to WebP: {len(output.getvalue())} bytes")
            return output
            
        except Exception as e:
            logger.error(f"Error converting to WebP: {str(e)}")
            raise ValueError(f"Failed to convert to WebP: {str(e)}")
    
    @staticmethod
    def process_upload(image_file: BinaryIO, image_type: str = 'post') -> Dict:
        """
        Process uploaded image: compress, resize, convert to WebP.
        
        This is the main orchestration method that coordinates all image processing steps.
        
        Args:
            image_file: File-like object containing the uploaded image
            image_type: Type of image (profile, post, fancam, community)
            
        Returns:
            Dictionary containing processed image data:
            {
                'original': BytesIO,
                'sizes': {size_name: BytesIO},
                'webp_sizes': {size_name: BytesIO},
                'metadata': {width, height, original_size, optimized_size}
            }
            
        Raises:
            ValueError: If image processing fails
        """
        try:
            # Get original image metadata
            image_file.seek(0)
            img = Image.open(image_file)
            original_width, original_height = img.size
            image_file.seek(0)
            original_size = len(image_file.read())
            image_file.seek(0)
            
            logger.info(f"Processing {image_type} image: {original_width}x{original_height}, {original_size} bytes")
            
            # Step 1: Compress original
            image_file.seek(0)
            compressed_original = ImageProcessor.compress_image(image_file)
            optimized_size = len(compressed_original.getvalue())
            
            # Step 2: Generate multiple sizes
            compressed_original.seek(0)
            sizes = ImageProcessor.generate_sizes(compressed_original)
            
            # Step 3: Convert each size to WebP
            webp_sizes = {}
            
            # Convert compressed original to WebP
            compressed_original.seek(0)
            webp_sizes['original'] = ImageProcessor.convert_to_webp(compressed_original)
            
            # Convert each size to WebP
            for size_name, size_file in sizes.items():
                size_file.seek(0)
                webp_sizes[size_name] = ImageProcessor.convert_to_webp(size_file)
                size_file.seek(0)  # Reset for later use
            
            # Prepare results
            compressed_original.seek(0)
            results = {
                'original': compressed_original,
                'sizes': sizes,
                'webp_sizes': webp_sizes,
                'metadata': {
                    'width': original_width,
                    'height': original_height,
                    'original_size': original_size,
                    'optimized_size': optimized_size,
                    'compression_ratio': round((1 - optimized_size / original_size) * 100, 2)
                }
            }
            
            logger.info(
                f"Image processing complete. "
                f"Compression: {results['metadata']['compression_ratio']}% reduction. "
                f"Generated {len(sizes)} sizes and {len(webp_sizes)} WebP versions."
            )
            
            return results
            
        except Exception as e:
            logger.error(f"Error processing upload: {str(e)}")
            raise ValueError(f"Failed to process image upload: {str(e)}")
