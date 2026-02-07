"""
Views for core functionality including image upload.
"""
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.files.base import ContentFile
from django.db import transaction
from django.core.cache import cache
import logging
import time
import uuid

from .models import OptimizedImage
from .serializers import ImageUploadSerializer, OptimizedImageSerializer
from .services.image_processor import ImageProcessor

logger = logging.getLogger(__name__)


class ImageUploadView(APIView):
    """
    API endpoint for uploading and processing images.
    
    POST /api/images/upload/
    
    Accepts multipart/form-data with:
    - image: Image file (JPEG, PNG, or GIF, max 10MB)
    - image_type: Type of image (profile, post, fancam, community)
    - upload_id: Optional upload ID for progress tracking
    
    Returns:
    - 201 Created: Image successfully uploaded and processed
    - 400 Bad Request: Invalid file or validation error
    - 500 Internal Server Error: Processing failed
    
    Progress tracking:
    - Client can provide upload_id to track progress
    - Progress is stored in cache and can be queried via GET request
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    @staticmethod
    def _update_progress(upload_id, stage, percentage, message=''):
        """
        Update upload progress in cache.
        
        Args:
            upload_id: Unique identifier for this upload
            stage: Current stage (upload, processing, saving, complete)
            percentage: Progress percentage (0-100)
            message: Optional status message
        """
        if not upload_id:
            return
        
        cache_key = f'upload_progress:{upload_id}'
        progress_data = {
            'stage': stage,
            'percentage': percentage,
            'message': message,
            'timestamp': time.time(),
        }
        cache.set(cache_key, progress_data, timeout=300)  # 5 minutes
        logger.debug(f"Upload {upload_id} progress: {stage} - {percentage}% - {message}")
    
    def get(self, request):
        """
        Get upload progress for a given upload_id.
        
        Query params:
        - upload_id: The upload ID to check progress for
        
        Returns progress data or 404 if not found.
        """
        upload_id = request.query_params.get('upload_id')
        if not upload_id:
            return Response(
                {'error': 'upload_id parameter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        cache_key = f'upload_progress:{upload_id}'
        progress_data = cache.get(cache_key)
        
        if not progress_data:
            return Response(
                {'error': 'Upload progress not found or expired'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        return Response(progress_data, status=status.HTTP_200_OK)
    
    def post(self, request):
        """
        Handle image upload and processing.
        
        Steps:
        1. Validate uploaded file (type, size)
        2. Process image (compress, resize, convert to WebP)
        3. Save all variants to storage
        4. Create OptimizedImage record
        5. Return URLs for all sizes and formats
        """
        # Get or generate upload_id for progress tracking
        upload_id = request.data.get('upload_id') or str(uuid.uuid4())
        
        try:
            # Stage 1: Validation (0-10%)
            self._update_progress(upload_id, 'validation', 5, 'Validating upload...')
            
            # Validate request data
            serializer = ImageUploadSerializer(data=request.data)
            if not serializer.is_valid():
                self._update_progress(upload_id, 'error', 0, 'Validation failed')
                return Response(
                    {'error': serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            image_file = serializer.validated_data['image']
            image_type = serializer.validated_data['image_type']
            
            self._update_progress(upload_id, 'validation', 10, 'Validation complete')
            
            # Stage 2: Processing (10-70%)
            logger.info(f"Processing {image_type} image upload from user {request.user.id}")
            self._update_progress(upload_id, 'processing', 15, 'Starting image processing...')
            
            # Process the uploaded image
            self._update_progress(upload_id, 'processing', 25, 'Compressing image...')
            processed_data = ImageProcessor.process_upload(
                image_file.file,
                image_type=image_type
            )
            
            self._update_progress(upload_id, 'processing', 70, 'Image processing complete')
            
            # Stage 3: Saving (70-95%)
            self._update_progress(upload_id, 'saving', 75, 'Saving image files...')
            
            # Create OptimizedImage record and save all variants
            with transaction.atomic():
                optimized_image = OptimizedImage(
                    image_type=image_type,
                    width=processed_data['metadata']['width'],
                    height=processed_data['metadata']['height'],
                    file_size=processed_data['metadata']['original_size'],
                    optimized_size=processed_data['metadata']['optimized_size'],
                )
                
                # Save original compressed image
                self._update_progress(upload_id, 'saving', 78, 'Saving original...')
                original_name = f"{image_type}_{request.user.id}_{optimized_image.id or 'new'}_original.jpg"
                optimized_image.original_file.save(
                    original_name,
                    ContentFile(processed_data['original'].read()),
                    save=False
                )
                
                # Save WebP version of original
                if 'original' in processed_data['webp_sizes']:
                    original_webp_name = f"{image_type}_{request.user.id}_{optimized_image.id or 'new'}_original.webp"
                    optimized_image.original_webp.save(
                        original_webp_name,
                        ContentFile(processed_data['webp_sizes']['original'].read()),
                        save=False
                    )
                
                # Save each size variant
                self._update_progress(upload_id, 'saving', 82, 'Saving size variants...')
                for size_name, size_file in processed_data['sizes'].items():
                    jpeg_field = getattr(optimized_image, size_name, None)
                    if jpeg_field is not None:
                        jpeg_name = f"{image_type}_{request.user.id}_{optimized_image.id or 'new'}_{size_name}.jpg"
                        jpeg_field.save(
                            jpeg_name,
                            ContentFile(size_file.read()),
                            save=False
                        )
                
                # Save WebP versions of each size
                self._update_progress(upload_id, 'saving', 88, 'Saving WebP versions...')
                for size_name, webp_file in processed_data['webp_sizes'].items():
                    if size_name == 'original':
                        continue  # Already handled above
                    
                    webp_field = getattr(optimized_image, f"{size_name}_webp", None)
                    if webp_field is not None:
                        webp_name = f"{image_type}_{request.user.id}_{optimized_image.id or 'new'}_{size_name}.webp"
                        webp_field.save(
                            webp_name,
                            ContentFile(webp_file.read()),
                            save=False
                        )
                
                # Save the model with all files
                self._update_progress(upload_id, 'saving', 95, 'Finalizing...')
                optimized_image.save()
            
            # Stage 4: Complete (100%)
            self._update_progress(upload_id, 'complete', 100, 'Upload complete!')
            
            logger.info(
                f"Successfully processed and saved {image_type} image {optimized_image.id}. "
                f"Compression: {processed_data['metadata']['compression_ratio']}%"
            )
            
            # Serialize and return response
            response_serializer = OptimizedImageSerializer(optimized_image)
            response_data = response_serializer.data
            response_data['upload_id'] = upload_id
            
            return Response(
                response_data,
                status=status.HTTP_201_CREATED
            )
            
        except ValueError as e:
            # Image processing errors
            logger.error(f"Image processing error: {str(e)}")
            self._update_progress(upload_id, 'error', 0, f'Processing failed: {str(e)}')
            return Response(
                {'error': f'Image processing failed: {str(e)}', 'upload_id': upload_id},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        except Exception as e:
            # Unexpected errors - handle upload interruptions gracefully
            logger.error(f"Unexpected error during image upload: {str(e)}", exc_info=True)
            self._update_progress(
                upload_id, 
                'error', 
                0, 
                'An unexpected error occurred. Please try again.'
            )
            return Response(
                {
                    'error': 'An unexpected error occurred while processing your image. Please try again.',
                    'upload_id': upload_id,
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
