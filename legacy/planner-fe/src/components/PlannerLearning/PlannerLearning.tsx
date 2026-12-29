import { Button, ConfigProvider, Modal, Tooltip } from 'antd';
import styles from './PlannerLearning.module.css';
import { useEffect, useState } from 'react';

type Props = { isOpen: boolean; handleClose: () => void };
interface Clip {
  name: string;
  url: string;
}

const PlannerLearning = (props: Props) => {
  const [videos, setVideos] = useState([]);
  const [currentUrl, setCurrentUrl] = useState<string>('');

  useEffect(() => {
    fetch(`${process.env.REACT_APP_SERVER }/videos`)
      .then((res) => res.json())
      .then((data) => {
        setVideos(data);
        if (data.length) {
          setCurrentUrl(data[0].url);
        }
      });
  }, []);

  return (
    <Modal
      className={styles['wrapper']}
      classNames={{ content: styles['modal'] }}
      open={props.isOpen}
      onCancel={props.handleClose}
      footer={null}
      styles={{ content: { padding: 0, borderRadius: 30 } }}
    >
      <div className={styles['modal_learning_details']}>
        <div className={styles['modal_right_div_details']}>
          <div className={styles['modal_right_div_title']}>לומדה PLANNER</div>
          <hr className={styles['separator']}></hr>
          <div className={styles['modal_right_div_parts']}>
            <ul className={styles['video_ul']}>
              {videos.map((clip: Clip) => {
                const isActive = clip.url === currentUrl;
                return (
                  <li
                    className={styles['video_il']}
                    key={clip.url}
                    onClick={() => setCurrentUrl(clip.url)}
                    style={{
                      color: isActive ? '#fff' : '',
                    }}
                  >
                    {clip.name}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        {currentUrl && (
          <div className={styles['modal_video']}>
            <video key={currentUrl} width="100%" height="100%" controls>
              <source src={currentUrl} type="video/mp4" />
            </video>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PlannerLearning;
