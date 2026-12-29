import React, { useState, useEffect } from 'react';
import noImgFound from '../media/bear_background.jpg';
import { readUserToken } from './session';

interface PhotoProps {
  username: string;
  workId?: string;
  name: string;
  big: boolean;
  size?: number;
}

const Photo: React.FC<PhotoProps> = ({
  username,
  workId,
  name,
  big,
  size,
}) => {
  const [imgStatus, setImgStatus] = useState<'loading' | 'success' | 'error'>(
    'loading',
  );
  const [currentImageUrl, setCurrentImageUrl] = useState<string>(noImgFound);

  // Extremely short timeout
  const TIMEOUT_DURATION = 2000;

  const apiImages = [
    `${process.env.REACT_APP_SERVER}/users/picture/${username}`,
  ];

  useEffect(() => {
    const loadImagesInOrder = async () => {
      let success = false;

      for (let i = 0; i < apiImages.length; i++) {

        const url = apiImages[i];

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(
            () => controller.abort(),
            TIMEOUT_DURATION,
          );

          const response = await fetch(url, {
            signal: controller.signal,
            method: 'GET',
            headers: { Authorization: `Bearer ${readUserToken()}` },
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            const blob = await response.blob();
            const imageUrl = URL.createObjectURL(blob);
            setCurrentImageUrl(imageUrl);
            setImgStatus('success');
            success = true;
            break;
          }
        } catch (error) {
          if (error) {
            console.warn(`Request timed out for: ${url}`);
          }
          continue;
        }
      }

      if (!success) {
        setImgStatus('error');
        setCurrentImageUrl(noImgFound);
      }
    };

    const timer = setTimeout(() => {
      loadImagesInOrder();
    }, 10);

    return () => clearTimeout(timer);
  }, [username, workId]);

  if (imgStatus === 'error') {
    const initials = name
      ?.split(' ')
      .map((part) => part[0]?.toUpperCase() || '')
      .join('')
      .substring(0, 2);
    return (
      <div
        style={{
          width: size ? `${size}px` : '40px',
          height: size ? `${size}px` : '40px',
          borderRadius: 'var(--card-radius)',
          backgroundColor: '#ccc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#666',
          fontWeight: 'bold',
          fontSize: big ? '16px' : '12px',
        }}
        title={username}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      height={big ? '34vh' : size ? `${size}px` : '40px'}
      width={big ? '34vh' : size ? `${size}px` : '40px'}
      style={{ borderRadius: 'var(--card-radius)' }}
      alt={username}
      src={currentImageUrl}
    />
  );
};

export default Photo;
