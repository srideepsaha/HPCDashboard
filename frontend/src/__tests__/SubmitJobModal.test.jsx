/* eslint-disable testing-library/no-wait-for-multiple-assertions */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SubmitJobModal from '../SubmitJobModal';
import * as api from '../api';

jest.mock('../api');

describe('SubmitJobModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSuccess = jest.fn();

  beforeEach(() => {
    api.postJobsBulkFile.mockResolvedValue({ inserted: 1 });
    api.fetchJob.mockResolvedValue({});

    delete window.location;
    window.location = { href: '' };

    jest.spyOn(Storage.prototype, 'setItem');
    Storage.prototype.setItem = jest.fn();
    global.console.error = jest.fn();

    // Mock File.prototype.text() method
    global.File.prototype.text = jest.fn().mockResolvedValue('{"event": "job_start", "job_id": "test_job_123"}');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when closed', () => {
    render(<SubmitJobModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.queryByText('New Job')).not.toBeInTheDocument();
  });

  it('renders modal when open', () => {
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.getByText('New Job')).toBeInTheDocument();
    expect(screen.getByText('Upload Job Data File')).toBeInTheDocument();
    expect(screen.getByText(/JSON\/NDJSON containing job_start/i)).toBeInTheDocument();
  });

  it('closes modal when close button is clicked', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const closeButton = screen.getByLabelText(/close/i);
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('closes modal when clicking backdrop', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // The backdrop is the first div with bg-black/50 class
    // eslint-disable-next-line testing-library/no-node-access
    const modalContainer = document.querySelector('.fixed.inset-0.z-50');
    // eslint-disable-next-line testing-library/no-node-access
    const backdrop = modalContainer.querySelector('.absolute.inset-0.bg-black\\/50');

    await user.click(backdrop);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('allows file selection via input', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"job_id": "123"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('test.json')).toBeInTheDocument();
    });
  });

  it('displays file info after selection', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"job_id": "123"}'], 'job_data.ndjson', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('job_data.ndjson')).toBeInTheDocument();
      expect(screen.getByText(/KB/i)).toBeInTheDocument();
    });
  });

  it('clears selected file', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"job_id": "123"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('test.json')).toBeInTheDocument();
    });

    const clearButton = screen.getByRole('button', { name: /clear/i });
    await user.click(clearButton);

    await waitFor(() => {
      expect(screen.queryByText('test.json')).not.toBeInTheDocument();
    });
  });

  it('disables upload button when no file selected', () => {
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    expect(uploadButton).toBeDisabled();
  });

  it('enables upload button when file is selected', async () => {
    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"job_id": "123"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await waitFor(() => {
      expect(uploadButton).not.toBeDisabled();
    });
  });

  it('uploads file successfully and navigates to job details', async () => {
    global.File.prototype.text = jest.fn().mockResolvedValue('{"event":"job_start","job_id":"12345.gadi-pbs"}');

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"event":"job_start","job_id":"12345.gadi-pbs"}'], 'test.json', {
      type: 'application/json',
    });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalledWith(file);
      expect(mockOnSuccess).toHaveBeenCalledWith({ job_id: '12345.gadi-pbs' });
      expect(window.location.href).toBe('/job/12345.gadi-pbs');
    });
  });

  it('handles multi-line NDJSON file', async () => {
    const fileContent = [
      '{"event":"job_start","job_id":"123.gadi-pbs"}',
      '{"job_id":"123.gadi-pbs","cpu_pct_sum":50}',
      '{"event":"job_end","job_id":"123.gadi-pbs","exit_status":0}',
    ].join('\n');
    global.File.prototype.text = jest.fn().mockResolvedValue(fileContent);

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File([fileContent], 'test.ndjson', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalled();
      expect(Storage.prototype.setItem).toHaveBeenCalledWith(
        'job_data_123.gadi-pbs',
        expect.any(String),
      );
    });
  });

  it('shows uploading state during upload', async () => {
    api.postJobsBulkFile.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ inserted: 5 }), 100)),
    );

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"event":"job_start","job_id":"123"}'], 'test.json', {
      type: 'application/json',
    });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    expect(screen.getByText(/uploading/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalled();
    });
  });

  it('handles file with empty content', async () => {
    global.File.prototype.text = jest.fn().mockResolvedValue('');

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} />);

    const file = new File([''], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(screen.getByText('File is empty')).toBeInTheDocument();
    });
  });

  it('handles invalid JSON content', async () => {
    global.File.prototype.text = jest.fn().mockResolvedValue('not valid json\ninvalid line');

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} />);

    const file = new File(['not valid json'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(screen.getByText('No valid JSON records found in file')).toBeInTheDocument();
    });
  });

  it('handles upload API error', async () => {
    api.postJobsBulkFile.mockRejectedValue(new Error('Network error'));
    global.File.prototype.text = jest.fn().mockResolvedValue('{"event":"job_start","job_id":"123"}');

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"event":"job_start","job_id":"123"}'], 'test.json', {
      type: 'application/json',
    });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('shows warning when no job_id found in file', async () => {
    global.File.prototype.text = jest.fn().mockResolvedValue('{"event":"some_event","data":"test"}');

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"event":"some_event","data":"test"}'], 'test.json', {
      type: 'application/json',
    });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(
        screen.getByText(/uploaded, but no job_id found in file/i),
      ).toBeInTheDocument();
    });
  });

  it('handles drag and drop', async () => {
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"job_id": "123"}'], 'dragged.json', { type: 'application/json' });
    // eslint-disable-next-line testing-library/no-node-access
    const dropZone = screen.getByText(/drag\/drop json or ndjson/i).closest('div');

    const dragEnterEvent = new Event('dragenter', { bubbles: true });
    Object.defineProperty(dragEnterEvent, 'dataTransfer', {
      value: { files: [file] },
    });

    const dropEvent = new Event('drop', { bubbles: true });
    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { files: [file] },
    });

    dropZone.dispatchEvent(dragEnterEvent);
    dropZone.dispatchEvent(dropEvent);

    await waitFor(() => {
      expect(screen.getByText('dragged.json')).toBeInTheDocument();
    });
  });

  it('accepts various file types', () => {
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const input = screen.getByLabelText(/choose file/i);
    expect(input).toHaveAttribute('accept', '.json,.ndjson,.log,application/json,text/plain');
  });

  it('extracts job_id from first job_start event', async () => {
    const fileContent = [
      '{"event":"job_start","job_id":"999.gadi-pbs"}',
      '{"job_id":"888.gadi-pbs","cpu_pct_sum":50}',
    ].join('\n');
    global.File.prototype.text = jest.fn().mockResolvedValue(fileContent);

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File([fileContent], 'test.ndjson', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(Storage.prototype.setItem).toHaveBeenCalledWith(
        'job_data_999.gadi-pbs',
        expect.any(String),
      );
      expect(window.location.href).toBe('/job/999.gadi-pbs');
    });
  });

  it('falls back to any job_id if no job_start found', async () => {
    const fileContent = '{"job_id":"555.gadi-pbs","cpu_pct_sum":75}';
    global.File.prototype.text = jest.fn().mockResolvedValue(fileContent);

    const user = userEvent.setup();
    render(<SubmitJobModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File([fileContent], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload file/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(Storage.prototype.setItem).toHaveBeenCalledWith(
        'job_data_555.gadi-pbs',
        expect.any(String),
      );
      expect(window.location.href).toBe('/job/555.gadi-pbs');
    });
  });
});
